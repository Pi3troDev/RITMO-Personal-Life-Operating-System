package br.com.pietroalves.dev.ritmo.health.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;

/**
 * Uma noite de sono.
 *
 * @param quality como a pessoa sentiu a noite, de 1 (ruim) a 5 (ótima); opcional
 */
public record SleepRequest(
        @NotNull LocalTime bedTime, @NotNull LocalTime wakeTime, @Min(1) @Max(5) Integer quality) {}
