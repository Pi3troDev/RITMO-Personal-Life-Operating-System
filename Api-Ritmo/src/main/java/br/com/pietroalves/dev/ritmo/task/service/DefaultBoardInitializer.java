package br.com.pietroalves.dev.ritmo.task.service;

import br.com.pietroalves.dev.ritmo.task.model.Board;
import br.com.pietroalves.dev.ritmo.task.model.BoardColumn;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.repository.BoardColumnRepository;
import br.com.pietroalves.dev.ritmo.task.repository.BoardRepository;
import br.com.pietroalves.dev.ritmo.user.event.UserRegisteredEvent;
import java.util.List;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Ouvinte do {@link UserRegisteredEvent}: cria o quadro Kanban padrão com suas cinco colunas. */
@Component
class DefaultBoardInitializer {

    private record ColumnTemplate(String name, StatusCategory category) {}

    private static final List<ColumnTemplate> COLUMNS = List.of(
            new ColumnTemplate("Backlog", StatusCategory.BACKLOG),
            new ColumnTemplate("A fazer", StatusCategory.TODO),
            new ColumnTemplate("Em andamento", StatusCategory.IN_PROGRESS),
            new ColumnTemplate("Em revisão", StatusCategory.IN_REVIEW),
            new ColumnTemplate("Concluído", StatusCategory.DONE));

    private final BoardRepository boards;
    private final BoardColumnRepository columns;

    DefaultBoardInitializer(BoardRepository boards, BoardColumnRepository columns) {
        this.boards = boards;
        this.columns = columns;
    }

    @EventListener
    void on(UserRegisteredEvent event) {
        UUID userId = event.userId();
        Board board = boards.save(new Board(userId, "Meu quadro", true));
        for (int i = 0; i < COLUMNS.size(); i++) {
            ColumnTemplate c = COLUMNS.get(i);
            columns.save(new BoardColumn(userId, board.getId(), c.name(), c.category(), (i + 1) * 1000.0));
        }
    }
}
