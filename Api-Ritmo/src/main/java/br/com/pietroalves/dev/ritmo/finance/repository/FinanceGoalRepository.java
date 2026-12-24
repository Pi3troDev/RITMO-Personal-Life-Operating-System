package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.FinanceGoal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code finance_goals}, sempre filtrado pelo dono. */
public interface FinanceGoalRepository extends JpaRepository<FinanceGoal, UUID> {

    List<FinanceGoal> findByUserIdOrderByCreatedAtAscIdAsc(UUID userId);

    Optional<FinanceGoal> findByIdAndUserId(UUID id, UUID userId);

    Optional<FinanceGoal> findByUserIdAndAccountId(UUID userId, UUID accountId);

    long countByUserId(UUID userId);
}
