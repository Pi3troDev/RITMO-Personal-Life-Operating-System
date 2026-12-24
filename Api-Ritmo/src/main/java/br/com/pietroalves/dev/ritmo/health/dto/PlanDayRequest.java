package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.WorkoutType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * O treino de um dia da semana. Substitui o que havia no dia.
 *
 * @param details exercícios ou o que mais a pessoa quiser lembrar
 */
public record PlanDayRequest(
        @NotBlank @Size(max = 80) String title,
        @NotNull WorkoutType type,
        @Size(max = 2000) String details) {}
