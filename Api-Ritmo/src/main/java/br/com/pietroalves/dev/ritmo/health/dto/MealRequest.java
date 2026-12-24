package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.MealKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Anotação (ou correção) de uma refeição.
 *
 * @param date nulo vale hoje
 */
public record MealRequest(
        LocalDate date, @NotNull MealKind kind, @NotBlank @Size(max = 500) String description) {}
