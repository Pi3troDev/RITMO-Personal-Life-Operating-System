package br.com.pietroalves.dev.ritmo.habit.dto;

import br.com.pietroalves.dev.ritmo.habit.model.CheckinStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Marca um dia.
 *
 * @param status {@code done} ou {@code skipped}; "em parte" sai do valor
 * @param value  quanto foi feito, para duração e quantidade; nulo significa a meta inteira
 */
public record CheckinRequest(@NotNull CheckinStatus status, @Min(1) @Max(100_000) Integer value) {}
