package br.com.pietroalves.dev.ritmo.finance.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Lança a conta fixa de um mês.
 *
 * @param month {@code AAAA-MM}
 */
public record LaunchRequest(@NotNull String month) {}
