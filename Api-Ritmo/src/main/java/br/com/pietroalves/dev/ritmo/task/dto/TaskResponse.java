package br.com.pietroalves.dev.ritmo.task.dto;

import br.com.pietroalves.dev.ritmo.task.model.Priority;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.Task;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Tarefa como a API devolve.
 *
 * @param id              id
 * @param title           título
 * @param description     descrição
 * @param status          status (vem da coluna)
 * @param priority        prioridade
 * @param position        ordem dentro da coluna
 * @param boardId         quadro
 * @param columnId        coluna
 * @param areaId          área da vida (pode ser nula)
 * @param projectId       projeto (pode ser nulo)
 * @param goalId          objetivo (pode ser nulo)
 * @param dueDate         prazo
 * @param scheduledStart  início agendado
 * @param estimateMinutes estimativa em minutos
 * @param spentMinutes    minutos já gastos
 * @param tags            etiquetas
 * @param notes           anotações
 * @param completedAt     quando foi concluída
 * @param createdAt       criada em
 * @param updatedAt       alterada em
 */
public record TaskResponse(
        UUID id,
        String title,
        String description,
        StatusCategory status,
        Priority priority,
        double position,
        UUID boardId,
        UUID columnId,
        UUID areaId,
        UUID projectId,
        UUID goalId,
        LocalDate dueDate,
        Instant scheduledStart,
        Integer estimateMinutes,
        int spentMinutes,
        List<String> tags,
        String notes,
        Instant completedAt,
        Instant createdAt,
        Instant updatedAt) {

    public static TaskResponse from(Task t) {
        return new TaskResponse(
                t.getId(),
                t.getTitle(),
                t.getDescription(),
                t.getStatus(),
                t.getPriority(),
                t.getPosition(),
                t.getBoardId(),
                t.getColumnId(),
                t.getAreaId(),
                t.getProjectId(),
                t.getGoalId(),
                t.getDueDate(),
                t.getScheduledStart(),
                t.getEstimateMinutes(),
                t.getSpentMinutes(),
                List.copyOf(t.getTags()),
                t.getNotes(),
                t.getCompletedAt(),
                t.getCreatedAt(),
                t.getUpdatedAt());
    }
}
