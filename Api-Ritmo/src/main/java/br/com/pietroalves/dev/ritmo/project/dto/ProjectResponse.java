package br.com.pietroalves.dev.ritmo.project.dto;

import br.com.pietroalves.dev.ritmo.project.model.Project;
import br.com.pietroalves.dev.ritmo.project.model.ProjectStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Projeto como a API devolve.
 *
 * @param id            id
 * @param name          nome
 * @param description   descrição
 * @param areaId        área da vida
 * @param status        situação
 * @param dueDate       prazo
 * @param siteUrl       endereço do site
 * @param repositoryUrl endereço do repositório
 * @param logoUpdatedAt quando o logo foi enviado; nulo se não há logo
 * @param openTaskCount tarefas ainda não concluídas
 * @param doneTaskCount tarefas concluídas
 * @param progress      0 a 100: concluídas sobre o total
 * @param createdAt     criado em
 */
public record ProjectResponse(
        UUID id,
        String name,
        String description,
        UUID areaId,
        ProjectStatus status,
        LocalDate dueDate,
        String siteUrl,
        String repositoryUrl,
        Instant logoUpdatedAt,
        long openTaskCount,
        long doneTaskCount,
        int progress,
        Instant createdAt) {

    public static ProjectResponse from(Project p, long open, long done, Instant logoUpdatedAt) {
        long total = open + done;
        int progress = total == 0 ? 0 : Math.round(done * 100f / total);
        return new ProjectResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getAreaId(),
                p.getStatus(),
                p.getDueDate(),
                p.getSiteUrl(),
                p.getRepositoryUrl(),
                logoUpdatedAt,
                open,
                done,
                progress,
                p.getCreatedAt());
    }
}
