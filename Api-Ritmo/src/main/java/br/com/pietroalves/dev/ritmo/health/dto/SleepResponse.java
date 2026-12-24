package br.com.pietroalves.dev.ritmo.health.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import br.com.pietroalves.dev.ritmo.health.model.SleepLog;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Uma noite de sono.
 *
 * @param date o dia em que a pessoa acordou
 */
public record SleepResponse(
        LocalDate date,
        @JsonFormat(pattern = "HH:mm") LocalTime bedTime,
        @JsonFormat(pattern = "HH:mm") LocalTime wakeTime,
        int minutes,
        Integer quality) {

    public static SleepResponse from(SleepLog log) {
        return new SleepResponse(
                log.getWokeOn(), log.getBedTime(), log.getWakeTime(), log.minutes(), log.getQuality());
    }
}
