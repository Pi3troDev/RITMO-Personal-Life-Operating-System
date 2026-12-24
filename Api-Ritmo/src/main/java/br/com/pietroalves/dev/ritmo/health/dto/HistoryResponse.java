package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.WeeklyActivity;
import java.time.LocalDate;
import java.util.List;

/**
 * O histórico.
 *
 * @param days  só os dias com algum registro, do mais novo para o mais antigo
 * @param weeks as últimas 8 semanas, da mais antiga para a atual
 */
public record HistoryResponse(List<Day> days, List<WeeklyActivity> weeks, GoalsResponse goals) {

    /** O que foi registrado em um dia. */
    public record Day(
            LocalDate date,
            List<WorkoutResponse> workouts,
            int waterMl,
            SleepResponse sleep,
            List<MealResponse> meals) {}
}
