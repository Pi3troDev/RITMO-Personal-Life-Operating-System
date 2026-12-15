package br.com.pietroalves.dev.ritmo.devspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * Criação e edição de uma ideia de projeto.
 *
 * @param stack     tecnologias pensadas, até 10
 * @param projectId o projeto em que a ideia virou; precisa ser do próprio usuário
 */
public record IdeaRequest(
        @NotBlank @Size(max = 120) @StorableText String title,
        @Size(max = 2000) @StorableText String description,
        @Size(max = 10) List<@NotBlank @Size(max = 30) @StorableText String> stack,
        UUID projectId) {}
