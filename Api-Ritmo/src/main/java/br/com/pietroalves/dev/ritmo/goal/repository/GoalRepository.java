package br.com.pietroalves.dev.ritmo.goal.repository;

import br.com.pietroalves.dev.ritmo.goal.model.Goal;
import br.com.pietroalves.dev.ritmo.goal.model.GoalStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code goals}, sempre filtrado pelo dono. */
public interface GoalRepository extends JpaRepository<Goal, UUID> {

    List<Goal> findByUserIdOrderByCreatedAt(UUID userId);

    Optional<Goal> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    long countByUserIdAndStatus(UUID userId, GoalStatus status);
}
