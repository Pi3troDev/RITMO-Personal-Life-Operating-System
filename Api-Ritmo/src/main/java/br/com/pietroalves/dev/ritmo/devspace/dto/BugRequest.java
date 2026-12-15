package br.com.pietroalves.dev.ritmo.devspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Criação e edição de um registro do diário de bugs. Texto opcional ausente vale vazio.
 *
 * @param tags      até 8, sem repetir
 * @param projectId um projeto do próprio usuário
 */
public record BugRequest(
        @NotBlank @Size(max = 160) @StorableText String title,
        @NotBlank @Size(max = 4000) @StorableText String problem,
        @Size(max = 4000) @StorableText String cause,
        @Size(max = 4000) @StorableText String solution,
        @Size(max = 8000) @StorableText String code,
        @Size(max = 30) @StorableText String language,
        @Size(max = 8) List<@NotBlank @Size(max = 30) @StorableText String> tags,
        UUID projectId,
        LocalDate solvedOn) {}
