package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.FinanceTransaction;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code finance_transactions}, sempre filtrado pelo dono. */
public interface FinanceTransactionRepository
        extends JpaRepository<FinanceTransaction, UUID>, JpaSpecificationExecutor<FinanceTransaction> {

    Optional<FinanceTransaction> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    /** Total por conta (a principal de cada lançamento) e por tipo. */
    @Query("select new "
            + "br.com.pietroalves.dev.ritmo.finance.repository.TypeTotal(t.accountId, t.type, sum(t.amountCents)) "
            + "from FinanceTransaction t where t.userId = :userId group by t.accountId, t.type")
    List<TypeTotal> totalsByAccount(@Param("userId") UUID userId);

    /** Total recebido por transferência em cada conta. */
    @Query("select new "
            + "br.com.pietroalves.dev.ritmo.finance.repository.TypeTotal(t.toAccountId, t.type, sum(t.amountCents)) "
            + "from FinanceTransaction t where t.userId = :userId and t.toAccountId is not null "
            + "group by t.toAccountId, t.type")
    List<TypeTotal> totalsReceivedByTransfer(@Param("userId") UUID userId);

    /** Total por categoria e tipo num período (datas incluídas). */
    @Query("select new "
            + "br.com.pietroalves.dev.ritmo.finance.repository.TypeTotal(t.categoryId, t.type, sum(t.amountCents)) "
            + "from FinanceTransaction t where t.userId = :userId and t.occurredOn between :from and :to "
            + "group by t.categoryId, t.type")
    List<TypeTotal> totalsByCategory(
            @Param("userId") UUID userId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** Total por dia e tipo num período (datas incluídas). */
    @Query("select new "
            + "br.com.pietroalves.dev.ritmo.finance.repository.DayTotal(t.occurredOn, t.type, sum(t.amountCents)) "
            + "from FinanceTransaction t where t.userId = :userId and t.occurredOn between :from and :to "
            + "group by t.occurredOn, t.type")
    List<DayTotal> totalsByDay(@Param("userId") UUID userId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** Total de cada tipo antes de uma data (para o saldo no início do mês). */
    @Query("select new "
            + "br.com.pietroalves.dev.ritmo.finance.repository.TypeTotal(t.userId, t.type, sum(t.amountCents)) "
            + "from FinanceTransaction t where t.userId = :userId and t.occurredOn < :date "
            + "group by t.userId, t.type")
    List<TypeTotal> totalsBefore(@Param("userId") UUID userId, @Param("date") LocalDate date);

    /** Lançamentos que tocam uma conta a partir de um dia. */
    @Query("select t from FinanceTransaction t where t.userId = :userId and t.occurredOn >= :from "
            + "and (t.accountId = :accountId or t.toAccountId = :accountId)")
    List<FinanceTransaction> touchingAccountSince(
            @Param("userId") UUID userId, @Param("accountId") UUID accountId, @Param("from") LocalDate from);

    @Query("select count(t) > 0 from FinanceTransaction t "
            + "where t.userId = :userId and (t.accountId = :accountId or t.toAccountId = :accountId)")
    boolean existsTouchingAccount(@Param("userId") UUID userId, @Param("accountId") UUID accountId);

    List<FinanceTransaction> findByUserIdAndRecurrenceMonth(UUID userId, LocalDate recurrenceMonth);

    boolean existsByRecurrenceIdAndRecurrenceMonth(UUID recurrenceId, LocalDate recurrenceMonth);
}
