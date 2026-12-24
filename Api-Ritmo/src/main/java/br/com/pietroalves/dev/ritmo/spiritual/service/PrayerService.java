package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.PrayerUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.model.Prayer;
import br.com.pietroalves.dev.ritmo.spiritual.repository.PrayerRepository;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os pedidos de oração. Pedido de outra pessoa é tratado como inexistente. */
@Service
public class PrayerService {

    static final int MAX_PER_USER = 1000;

    private final PrayerRepository prayers;
    private final SpiritualDates dates;

    public PrayerService(PrayerRepository prayers, SpiritualDates dates) {
        this.prayers = prayers;
        this.dates = dates;
    }

    @Transactional(readOnly = true)
    public List<PrayerResponse> list(UUID userId) {
        return prayers.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .map(PrayerResponse::from)
                .toList();
    }

    @Transactional
    public PrayerResponse create(UUID userId, PrayerUpsertRequest request) {
        if (prayers.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " pedidos. Apague algum para continuar.");
        }
        Prayer prayer = new Prayer(userId);
        apply(prayer, request, userId);
        return PrayerResponse.from(prayers.saveAndFlush(prayer));
    }

    @Transactional
    public PrayerResponse update(UUID userId, UUID id, PrayerUpsertRequest request) {
        Prayer prayer = require(userId, id);
        apply(prayer, request, userId);
        return PrayerResponse.from(prayer);
    }

    /** Os momentos de oração ligados ao pedido ficam, sem o vínculo. */
    @Transactional
    public void delete(UUID userId, UUID id) {
        prayers.delete(require(userId, id));
    }

    /** Falha com 404 se o pedido não existir ou não for do usuário. */
    @Transactional(readOnly = true)
    public void requireOwned(UUID userId, UUID id) {
        require(userId, id);
    }

    private void apply(Prayer prayer, PrayerUpsertRequest request, UUID userId) {
        prayer.change(
                request.title().strip(),
                Texts.clean(request.details()),
                Objects.requireNonNullElse(request.status(), prayer.getStatus()),
                Texts.clean(request.testimony()),
                dates.today(userId));
    }

    private Prayer require(UUID userId, UUID id) {
        return prayers.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido não encontrado."));
    }
}
