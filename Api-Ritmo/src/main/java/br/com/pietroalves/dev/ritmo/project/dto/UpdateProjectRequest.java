package br.com.pietroalves.dev.ritmo.project.dto;

import br.com.pietroalves.dev.ritmo.common.WebUrl;
import br.com.pietroalves.dev.ritmo.project.model.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Dados para editar um projeto (substitui os campos editáveis).
 *
 * @param name          nome (obrigatório)
 * @param description   descrição
 * @param areaId        área da vida
 * @param status        situação (obrigatória)
 * @param dueDate       prazo
 * @param siteUrl       endereço do site
 * @param repositoryUrl endereço do repositório
 */
public record UpdateProjectRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 2000) String description,
        UUID areaId,
        @NotNull ProjectStatus status,
        LocalDate dueDate,
        @WebUrl String siteUrl,
        @WebUrl String repositoryUrl) {}
