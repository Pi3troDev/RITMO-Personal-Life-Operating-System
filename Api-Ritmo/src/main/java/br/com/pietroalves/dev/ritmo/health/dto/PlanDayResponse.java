package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.WorkoutPlanDay;
import br.com.pietroalves.dev.ritmo.health.model.WorkoutType;

/**
 * Um dia do plano.
 *
 * @param weekday 1 = segunda ... 7 = domingo
 */
public record PlanDayResponse(int weekday, String title, WorkoutType type, String details) {

    public static PlanDayResponse from(WorkoutPlanDay day) {
        return new PlanDayResponse(day.getWeekday(), day.getTitle(), day.getType(), day.getDetails());
    }
}
