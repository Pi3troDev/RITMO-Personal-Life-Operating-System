package br.com.pietroalves.dev.ritmo.health.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * Água a somar no dia. Um valor negativo desfaz um toque a mais.
 *
 * @param date nulo vale hoje
 */
public record WaterRequest(@NotNull @Min(-5000) @Max(5000) Integer amountMl, LocalDate date) {}
