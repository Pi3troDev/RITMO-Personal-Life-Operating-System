package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.WorkoutType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Registro (ou correção) de um treino ou caminhada.
 *
 * @param date   nulo vale hoje
 * @param effort quanto a pessoa sentiu de esforço, de 1 (leve) a 5 (muito pesado)
 */
public record WorkoutRequest(
        LocalDate date,
        @NotNull WorkoutType type,
        @NotBlank @Size(max = 80) String title,
        @NotNull @Min(1) @Max(1440) Integer durationMinutes,
        @Min(1) @Max(1_000_000) Integer distanceMeters,
        @Min(1) @Max(5) Integer effort,
        @Size(max = 2000) String notes) {}
