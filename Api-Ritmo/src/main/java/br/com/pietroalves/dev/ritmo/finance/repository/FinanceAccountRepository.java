package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.FinanceAccount;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code finance_accounts}, sempre filtrado pelo dono. */
public interface FinanceAccountRepository extends JpaRepository<FinanceAccount, UUID> {

    List<FinanceAccount> findByUserIdOrderByCreatedAtAscIdAsc(UUID userId);

    Optional<FinanceAccount> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
