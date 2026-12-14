package br.com.pietroalves.dev.ritmo.task.dto;

import br.com.pietroalves.dev.ritmo.task.model.Board;
import br.com.pietroalves.dev.ritmo.task.model.BoardColumn;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import java.util.List;
import java.util.UUID;

/**
 * Quadro Kanban com suas colunas.
 *
 * @param id      id do quadro
 * @param name    nome
 * @param columns colunas na ordem de exibição
 */
public record BoardResponse(UUID id, String name, List<ColumnResponse> columns) {

    /**
     * Coluna do quadro.
     *
     * @param id             id
     * @param name           nome
     * @param statusCategory status que as tarefas desta coluna têm
     * @param position       ordem
     */
    public record ColumnResponse(UUID id, String name, StatusCategory statusCategory, double position) {}

    public static BoardResponse from(Board board, List<BoardColumn> columns) {
        return new BoardResponse(
                board.getId(),
                board.getName(),
                columns.stream()
                        .map(c -> new ColumnResponse(c.getId(), c.getName(), c.getStatusCategory(), c.getPosition()))
                        .toList());
    }
}
