package br.com.pietroalves.dev.ritmo.health.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.health.dto.SleepRequest;
import br.com.pietroalves.dev.ritmo.health.dto.SleepResponse;
import br.com.pietroalves.dev.ritmo.health.model.SleepLog;
import br.com.pietroalves.dev.ritmo.health.repository.SleepLogRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O sono: uma noite por dia, identificada pelo dia em que a pessoa acordou. */
@Service
public class SleepService {

    private final SleepLogRepository nights;
    private final HealthCalendar calendar;

    public SleepService(SleepLogRepository nights, HealthCalendar calendar) {
        this.nights = nights;
        this.calendar = calendar;
    }

    @Transactional
    public SleepResponse save(UUID userId, LocalDate date, SleepRequest request) {
        LocalDate day = calendar.resolve(userId, date);
        LocalTime bed = request.bedTime().truncatedTo(ChronoUnit.MINUTES);
        LocalTime wake = request.wakeTime().truncatedTo(ChronoUnit.MINUTES);
        if (bed.equals(wake)) {
            throw new InvalidRequestException("A hora de dormir e a de acordar não podem ser iguais.");
        }
        nights.upsert(userId, day, bed, wake, request.quality());
        return SleepResponse.from(new SleepLog(userId, day, bed, wake, request.quality()));
    }

    @Transactional
    public void delete(UUID userId, LocalDate date) {
        nights.delete(nights.findByUserIdAndWokeOn(userId, date)
                .orElseThrow(() -> new ResourceNotFoundException("Não há sono anotado nesse dia.")));
    }
}
