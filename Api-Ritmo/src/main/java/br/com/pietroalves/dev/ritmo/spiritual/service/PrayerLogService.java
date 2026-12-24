package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerLogRequest;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerLogResponse;
import br.com.pietroalves.dev.ritmo.spiritual.model.PrayerLog;
import br.com.pietroalves.dev.ritmo.spiritual.repository.PrayerLogRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os momentos de oração. O pedido ligado precisa ser do mesmo dono. */
@Service
public class PrayerLogService {

    static final int MAX_PER_USER = 5000;

    private final PrayerLogRepository logs;
    private final PrayerService prayers;
    private final SpiritualDates dates;

    public PrayerLogService(PrayerLogRepository logs, PrayerService prayers, SpiritualDates dates) {
        this.logs = logs;
        this.prayers = prayers;
        this.dates = dates;
    }

    @Transactional(readOnly = true)
    public List<PrayerLogResponse> latest(UUID userId) {
        return logs.findTop100ByUserIdOrderByPrayedOnDescCreatedAtDesc(userId).stream()
                .map(PrayerLogResponse::from)
                .toList();
    }

    @Transactional
    public PrayerLogResponse create(UUID userId, PrayerLogRequest request) {
        if (logs.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " registros. Apague alguns para continuar.");
        }
        if (request.requestId() != null) {
            prayers.requireOwned(userId, request.requestId());
        }
        PrayerLog log = new PrayerLog(
                userId,
                request.requestId(),
                dates.pastOrToday(userId, request.date()),
                request.minutes(),
                Texts.clean(request.note()));
        return PrayerLogResponse.from(logs.saveAndFlush(log));
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        PrayerLog log = logs.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Registro não encontrado."));
        logs.delete(log);
    }
}
