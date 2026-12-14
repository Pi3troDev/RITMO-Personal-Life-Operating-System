package br.com.pietroalves.dev.ritmo.task.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.util.UUID;

/**
 * Move uma tarefa para uma coluna (arrastar e soltar no Kanban).
 *
 * @param columnId coluna de destino
 * @param position posição na coluna; se ausente, vai para o fim. O front calcula um número entre os
 *                 vizinhos, assim ninguém precisa renumerar o resto.
 */
public record MoveTaskRequest(@NotNull UUID columnId, @PositiveOrZero Double position) {}
