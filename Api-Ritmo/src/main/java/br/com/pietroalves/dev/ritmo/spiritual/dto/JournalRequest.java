package br.com.pietroalves.dev.ritmo.spiritual.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Uma anotação de gratidão.
 *
 * @param date nulo vale hoje (na edição, mantém o dia)
 */
public record JournalRequest(LocalDate date, @NotBlank @Size(max = 2000) String text) {}
