package br.com.pietroalves.dev.ritmo.health.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** As metas pessoais. Substitui as duas; nulo tira a meta. */
public record GoalsRequest(@Min(100) @Max(10000) Integer waterGoalMl, @Min(1) @Max(21) Integer weeklyWorkouts) {}
