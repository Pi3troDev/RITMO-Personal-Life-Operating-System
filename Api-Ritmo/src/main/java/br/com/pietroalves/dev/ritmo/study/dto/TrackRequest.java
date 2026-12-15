package br.com.pietroalves.dev.ritmo.study.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.study.model.TrackStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/**
 * Criação e edição de uma trilha.
 *
 * @param color               nulo vale {@code jade}
 * @param goalId              um objetivo do próprio usuário
 * @param weeklyTargetMinutes meta da semana, no máximo os minutos que uma semana tem
 * @param status              nulo vale {@code active}
 */
public record TrackRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 2000) String description,
        PaletteColor color,
        UUID goalId,
        @Min(1) @Max(10_080) Integer weeklyTargetMinutes,
        TrackStatus status) {}
