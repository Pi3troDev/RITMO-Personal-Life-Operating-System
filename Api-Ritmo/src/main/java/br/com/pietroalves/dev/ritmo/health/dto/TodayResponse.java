package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.WeeklyActivity;
import java.time.LocalDate;
import java.util.List;

/**
 * Tudo que a tela "Hoje" mostra.
 *
 * @param plan  o treino planejado para hoje; nulo se não há
 * @param sleep a noite que terminou hoje; nulo se ainda não anotada
 * @param week  a semana corrente
 */
public record TodayResponse(
        LocalDate date,
        PlanDayResponse plan,
        List<WorkoutResponse> workouts,
        int waterMl,
        SleepResponse sleep,
        List<MealResponse> meals,
        WeeklyActivity week,
        GoalsResponse goals) {}
