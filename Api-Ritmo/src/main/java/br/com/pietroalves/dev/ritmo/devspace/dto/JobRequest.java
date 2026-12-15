package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.common.WebUrl;
import br.com.pietroalves.dev.ritmo.devspace.model.JobStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Criação e edição de uma vaga.
 *
 * @param link só {@code http} ou {@code https}
 */
public record JobRequest(
        @NotBlank @Size(max = 120) @StorableText String company,
        @NotBlank @Size(max = 120) @StorableText String role,
        @WebUrl @StorableText String link,
        @NotNull JobStatus status,
        LocalDate appliedOn,
        @Size(max = 4000) @StorableText String notes) {}
