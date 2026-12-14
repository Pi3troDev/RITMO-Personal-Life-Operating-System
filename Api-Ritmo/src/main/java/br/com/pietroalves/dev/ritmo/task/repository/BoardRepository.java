package br.com.pietroalves.dev.ritmo.task.repository;

import br.com.pietroalves.dev.ritmo.task.model.Board;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code boards}. */
public interface BoardRepository extends JpaRepository<Board, UUID> {

    /** O quadro padrão do usuário (existe no máximo um, garantido por índice único parcial no banco). */
    Optional<Board> findByUserIdAndDefaultBoardTrue(UUID userId);
}
