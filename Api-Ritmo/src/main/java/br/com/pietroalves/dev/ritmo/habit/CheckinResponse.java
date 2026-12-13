package br.com.pietroalves.dev.ritmo.habit;

import java.time.LocalDate;
import java.util.UUID;

/** O registro de um dia. */
public record CheckinResponse(UUID habitId, LocalDate date, CheckinStatus status, Integer value) {

    static CheckinResponse from(HabitCheckin checkin) {
        return new CheckinResponse(checkin.getHabitId(), checkin.getDay(), checkin.getStatus(), checkin.getAmount());
    }
}
