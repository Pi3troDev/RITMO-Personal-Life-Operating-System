package br.com.pietroalves.dev.ritmo.goal.repository;

import br.com.pietroalves.dev.ritmo.goal.model.GoalMilestone;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code goal_milestones}. Quem chama confere antes o dono do objetivo. */
public interface GoalMilestoneRepository extends JpaRepository<GoalMilestone, UUID> {

    List<GoalMilestone> findByGoalIdInOrderByPosition(Collection<UUID> goalIds);

    Optional<GoalMilestone> findByIdAndGoalId(UUID id, UUID goalId);
}
