package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.Recurrence;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code finance_recurrences}, sempre filtrado pelo dono. */
public interface RecurrenceRepository extends JpaRepository<Recurrence, UUID> {

    List<Recurrence> findByUserIdOrderByDayOfMonthAscDescriptionAsc(UUID userId);

    Optional<Recurrence> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByUserIdAndAccountId(UUID userId, UUID accountId);

    long countByUserId(UUID userId);
}
