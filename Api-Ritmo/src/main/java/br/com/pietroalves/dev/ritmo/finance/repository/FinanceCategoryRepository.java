package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.CategoryKind;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceCategory;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code finance_categories}, sempre filtrado pelo dono. */
public interface FinanceCategoryRepository extends JpaRepository<FinanceCategory, UUID> {

    List<FinanceCategory> findByUserId(UUID userId);

    Optional<FinanceCategory> findByIdAndUserId(UUID id, UUID userId);

    Optional<FinanceCategory> findByUserIdAndKindAndNameIgnoreCase(UUID userId, CategoryKind kind, String name);

    long countByUserId(UUID userId);
}
