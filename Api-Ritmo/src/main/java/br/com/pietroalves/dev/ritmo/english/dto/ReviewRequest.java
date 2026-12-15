package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.english.model.ReviewGrade;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * Uma revisão de cartão.
 *
 * @param date  o dia da revisão: no máximo 1 dia à frente de hoje e 7 dias atrás
 * @param grade como o usuário avaliou
 */
public record ReviewRequest(@NotNull LocalDate date, @NotNull ReviewGrade grade) {}
