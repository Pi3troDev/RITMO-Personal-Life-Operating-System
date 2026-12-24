package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.Budget;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code finance_budgets}, sempre filtrado pelo dono. */
public interface BudgetRepository extends JpaRepository<Budget, UUID> {

    List<Budget> findByUserIdAndMonth(UUID userId, LocalDate month);

    Optional<Budget> findByUserIdAndCategoryIdAndMonth(UUID userId, UUID categoryId, LocalDate month);
}
