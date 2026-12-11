package br.com.pietroalves.dev.ritmo.task;

import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Leitura do quadro Kanban do usuário. */
@Service
public class BoardService {

    private final BoardRepository boards;
    private final BoardColumnRepository columns;

    public BoardService(BoardRepository boards, BoardColumnRepository columns) {
        this.boards = boards;
        this.columns = columns;
    }

    @Transactional(readOnly = true)
    public BoardResponse getDefault(UUID userId) {
        Board board = boards.findByUserIdAndDefaultBoardTrue(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Quadro não encontrado."));
        return BoardResponse.from(board, columns.findByBoardIdAndUserIdOrderByPositionAsc(board.getId(), userId));
    }
}
