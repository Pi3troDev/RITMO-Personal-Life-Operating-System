package br.com.pietroalves.dev.ritmo.study.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Registro e edição de uma sessão de estudo.
 *
 * @param trackId pode faltar; quando só o tópico vem, a trilha é a dele
 * @param date    hoje ou antes, no fuso do usuário
 * @param title   o que se estudou
 * @param notes   nulo vale vazio
 */
public record StudySessionRequest(
        UUID trackId,
        UUID topicId,
        @NotNull LocalDate date,
        @NotNull @Min(1) @Max(1440) Integer minutes,
        @NotBlank @Size(max = 200) String title,
        @Size(max = 4000) String notes) {}
