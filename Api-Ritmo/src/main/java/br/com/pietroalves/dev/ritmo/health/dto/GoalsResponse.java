package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.HealthGoals;

/** As metas pessoais; nulo quer dizer sem meta. */
public record GoalsResponse(Integer waterGoalMl, Integer weeklyWorkouts) {

    public static GoalsResponse from(HealthGoals goals) {
        return new GoalsResponse(goals.getWaterGoalMl(), goals.getWeeklyWorkouts());
    }
}
