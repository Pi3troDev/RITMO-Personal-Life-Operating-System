package br.com.pietroalves.dev.ritmo.task.dto;

import br.com.pietroalves.dev.ritmo.task.model.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Dados para editar uma tarefa (substitui os campos editáveis). Para mudar de coluna use o
 * endpoint de mover.
 *
 * @param title           título (obrigatório)
 * @param description     descrição
 * @param areaId          área da vida
 * @param projectId       projeto ao qual a tarefa pertence
 * @param goalId          objetivo para o qual ela conta
 * @param priority        prioridade
 * @param dueDate         prazo
 * @param scheduledStart  início agendado
 * @param estimateMinutes estimativa em minutos
 * @param tags            até 20 etiquetas
 * @param notes           anotações
 */
public record UpdateTaskRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 10_000) String description,
        UUID areaId,
        UUID projectId,
        UUID goalId,
        Priority priority,
        LocalDate dueDate,
        Instant scheduledStart,
        @Positive Integer estimateMinutes,
        @Size(max = 20) List<@NotBlank @Size(max = 30) String> tags,
        @Size(max = 10_000) String notes) {}
