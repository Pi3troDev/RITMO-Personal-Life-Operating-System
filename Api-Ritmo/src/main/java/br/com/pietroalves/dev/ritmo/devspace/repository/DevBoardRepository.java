package br.com.pietroalves.dev.ritmo.devspace.repository;

import br.com.pietroalves.dev.ritmo.devspace.dto.BoardSummaryResponse;
import br.com.pietroalves.dev.ritmo.devspace.model.DevBoard;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code dev_boards}, sempre filtrado pelo dono. */
public interface DevBoardRepository extends JpaRepository<DevBoard, UUID> {

    /** A lista não carrega os desenhos, que podem ter centenas de KB cada. */
    @Query("""
            select new br.com.pietroalves.dev.ritmo.devspace.dto.BoardSummaryResponse(
                b.id, b.name, b.version, b.nodeCount, b.updatedAt, b.createdAt)
            from DevBoard b
            where b.userId = :userId
            order by b.updatedAt desc, b.id""")
    List<BoardSummaryResponse> summariesOf(@Param("userId") UUID userId);

    Optional<DevBoard> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
