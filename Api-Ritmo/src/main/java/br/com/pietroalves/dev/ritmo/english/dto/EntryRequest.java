package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.devspace.dto.StorableText;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Criação e edição de um texto do diário de escrita. A contagem de palavras é feita pelo servidor.
 *
 * @param date   hoje ou antes, no fuso do usuário
 * @param prompt o tema proposto; ausente vale vazio
 */
public record EntryRequest(
        @NotNull LocalDate date,
        @Size(max = 200) @StorableText String prompt,
        @NotBlank @Size(max = 4000) @StorableText String text) {}
