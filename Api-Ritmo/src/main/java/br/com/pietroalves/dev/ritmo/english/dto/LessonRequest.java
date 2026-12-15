package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.devspace.dto.StorableText;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Registro e edição do que se aprendeu numa aula. Texto opcional ausente vale vazio.
 *
 * @param date     hoje ou antes, no fuso do usuário
 * @param eventRef o {@code refId} do item da agenda; a mesma aula (evento e dia) só entra uma vez
 * @param rating   de 1 a 5, ou nulo se o usuário não avaliou
 */
public record LessonRequest(
        @NotNull LocalDate date,
        @NotBlank @Size(max = 160) @StorableText String title,
        @NotNull @Min(1) @Max(300) Integer minutes,
        @Size(max = 120) @StorableText String eventRef,
        @Size(max = 2000) @StorableText String learned,
        @Size(max = 2000) @StorableText String mistakes,
        @Size(max = 1000) @StorableText String nextSteps,
        @Min(1) @Max(5) Integer rating) {}
