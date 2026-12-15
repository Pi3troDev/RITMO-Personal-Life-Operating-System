package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.devspace.model.SkillArea;
import br.com.pietroalves.dev.ritmo.devspace.model.SkillStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Criação e edição de uma habilidade.
 *
 * @param catalogKey o item do catálogo do front; nulo quando o usuário criou a habilidade
 */
public record DevSkillRequest(
        @Pattern(regexp = "^[a-z0-9-]{1,60}$") String catalogKey,
        @NotNull SkillArea area,
        @NotBlank @Size(max = 80) @StorableText String name,
        @NotNull SkillStatus status) {}
