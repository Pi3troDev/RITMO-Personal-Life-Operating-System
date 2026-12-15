package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.devspace.dto.StorableText;
import br.com.pietroalves.dev.ritmo.english.model.CardKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Criação e edição de um cartão de vocabulário. Texto opcional ausente vale vazio.
 *
 * @param term o termo em inglês; único por usuário, sem diferenciar maiúsculas
 * @param tags até 8, sem repetir
 */
public record CardRequest(
        @NotNull CardKind kind,
        @NotBlank @Size(max = 200) @StorableText String term,
        @NotBlank @Size(max = 500) @StorableText String meaning,
        @Size(max = 500) @StorableText String example,
        @Size(max = 500) @StorableText String note,
        @Size(max = 8) List<@NotBlank @Size(max = 30) @StorableText String> tags) {}
