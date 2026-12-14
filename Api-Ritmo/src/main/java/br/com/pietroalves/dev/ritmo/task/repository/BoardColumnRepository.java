package br.com.pietroalves.dev.ritmo.task.repository;

import br.com.pietroalves.dev.ritmo.task.model.BoardColumn;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code board_columns}. Toda busca de uma coluna específica filtra pelo dono. */
public interface BoardColumnRepository extends JpaRepository<BoardColumn, UUID> {

    List<BoardColumn> findByBoardIdAndUserIdOrderByPositionAsc(UUID boardId, UUID userId);

    Optional<BoardColumn> findByIdAndUserId(UUID id, UUID userId);

    /** Primeira coluna de uma categoria no quadro (ex.: a coluna "A fazer" do quadro padrão). */
    Optional<BoardColumn> findFirstByBoardIdAndUserIdAndStatusCategoryOrderByPositionAsc(
            UUID boardId, UUID userId, StatusCategory statusCategory);
}
