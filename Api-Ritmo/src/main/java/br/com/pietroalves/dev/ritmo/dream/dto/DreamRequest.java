package br.com.pietroalves.dev.ritmo.dream.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Criação e edição de um sonho.
 *
 * @param why            por que esse sonho importa; nulo vale vazio
 * @param goalId         um objetivo do próprio usuário
 * @param manualProgress usado quando não há objetivo ligado; nulo vale 0
 * @param achieved       sonho realizado; nulo vale {@code false}
 */
public record DreamRequest(
        @NotBlank @Size(max = 120) String title,
        @Size(max = 2000) String why,
        LocalDate targetDate,
        UUID goalId,
        @Min(0) @Max(100) Integer manualProgress,
        Boolean achieved) {}
