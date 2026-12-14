package br.com.pietroalves.dev.ritmo.habit.dto;

import br.com.pietroalves.dev.ritmo.habit.model.CheckinStatus;
import br.com.pietroalves.dev.ritmo.habit.model.HabitCheckin;
import java.time.LocalDate;
import java.util.UUID;

/** O registro de um dia. */
public record CheckinResponse(UUID habitId, LocalDate date, CheckinStatus status, Integer value) {

    public static CheckinResponse from(HabitCheckin checkin) {
        return new CheckinResponse(checkin.getHabitId(), checkin.getDay(), checkin.getStatus(), checkin.getAmount());
    }
}
