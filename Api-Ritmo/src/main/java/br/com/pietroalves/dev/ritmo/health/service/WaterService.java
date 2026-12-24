package br.com.pietroalves.dev.ritmo.health.service;

import br.com.pietroalves.dev.ritmo.health.dto.WaterRequest;
import br.com.pietroalves.dev.ritmo.health.dto.WaterResponse;
import br.com.pietroalves.dev.ritmo.health.model.WaterDay;
import br.com.pietroalves.dev.ritmo.health.repository.WaterDayRepository;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A água do dia. */
@Service
public class WaterService {

    static final int MAX_PER_DAY_ML = 10_000;

    private final WaterDayRepository water;
    private final HealthCalendar calendar;

    public WaterService(WaterDayRepository water, HealthCalendar calendar) {
        this.water = water;
        this.calendar = calendar;
    }

    @Transactional
    public WaterResponse add(UUID userId, WaterRequest request) {
        LocalDate date = calendar.resolve(userId, request.date());
        water.add(userId, date, request.amountMl(), MAX_PER_DAY_ML);
        WaterDay day = water.findByUserIdAndDrankOn(userId, date)
                .orElseGet(() -> new WaterDay(userId, date, 0));
        return new WaterResponse(date, day.getTotalMl());
    }
}
