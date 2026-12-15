package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.devspace.dto.StorableText;
import br.com.pietroalves.dev.ritmo.english.model.PracticeSkill;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Registro e edição de uma prática. Texto opcional ausente vale vazio.
 *
 * @param date hoje ou antes, no fuso do usuário
 */
public record PracticeRequest(
        @NotNull LocalDate date,
        @NotNull PracticeSkill skill,
        @NotNull @Min(1) @Max(600) Integer minutes,
        @Size(max = 300) @StorableText String note) {}
