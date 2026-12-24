package br.com.pietroalves.dev.ritmo.finance.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class FinanceRulesTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);
    private static final Instant VALUED_AT = Instant.parse("2026-12-16T12:00:00Z");

    private static FinanceTransaction movement(
            TransactionType type, long cents, LocalDate date, UUID from, UUID to, Instant createdAt) {
        FinanceTransaction transaction = new FinanceTransaction(UUID.randomUUID());
        transaction.change(type, "  Lançamento ", cents, date, UUID.randomUUID(), from, to, "  ");
        ReflectionTestUtils.setField(transaction, "createdAt", createdAt);
        return transaction;
    }

    @Test
    void theTypeDecidesTheSignAndTransfersHaveNoCategory() {
        UUID mine = UUID.randomUUID();
        UUID other = UUID.randomUUID();
        FinanceTransaction income = movement(TransactionType.INCOME, 500, TODAY, mine, other, VALUED_AT);
        FinanceTransaction expense = movement(TransactionType.EXPENSE, 500, TODAY, mine, null, VALUED_AT);
        FinanceTransaction transfer = movement(TransactionType.TRANSFER, 500, TODAY, mine, other, VALUED_AT);

        assertThat(income.effectOn(mine)).isEqualTo(500);
        assertThat(income.getToAccountId()).isNull();
        assertThat(income.getDescription()).isEqualTo("Lançamento");
        assertThat(income.getNote()).isNull();
        assertThat(expense.effectOn(mine)).isEqualTo(-500);
        assertThat(expense.effectOn(other)).isZero();
        assertThat(transfer.effectOn(mine)).isEqualTo(-500);
        assertThat(transfer.effectOn(other)).isEqualTo(500);
        assertThat(transfer.getCategoryId()).isNull();
    }

    @Test
    void investmentValueFollowsOnlyWhatHappenedAfterItWasInformed() {
        UUID id = UUID.randomUUID();
        UUID bank = UUID.randomUUID();
        FinanceAccount account = new FinanceAccount(UUID.randomUUID());
        ReflectionTestUtils.setField(account, "id", id);
        account.change(" Tesouro ", AccountKind.INVESTMENT, 0, false);
        assertThat(account.currentValue(1000, List.of())).isEqualTo(1000);

        account.informValue(1200, TODAY, VALUED_AT);
        List<FinanceTransaction> movements = List.of(
                // já estavam no valor informado
                movement(TransactionType.TRANSFER, 1, TODAY.minusDays(1), bank, id, VALUED_AT.plusSeconds(60)),
                movement(TransactionType.TRANSFER, 2, TODAY, bank, id, VALUED_AT.minusSeconds(60)),
                // vieram depois
                movement(TransactionType.TRANSFER, 300, TODAY, bank, id, VALUED_AT.plusSeconds(60)),
                movement(TransactionType.TRANSFER, 100, TODAY.plusDays(1), id, bank, VALUED_AT.minusSeconds(60)));

        assertThat(account.currentValue(1003, movements)).isEqualTo(1400);
        assertThat(account.isReserved()).isTrue();

        account.change("Conta", AccountKind.CHECKING, 0, false);
        assertThat(account.getCurrentValueCents()).isNull();
        assertThat(account.getValuedOn()).isNull();
        assertThat(account.isReserved()).isFalse();
    }

    @Test
    void dueDayFallsOnTheLastDayOfShortMonthsAndNeverBeforeTheStart() {
        Recurrence rent = new Recurrence(UUID.randomUUID(), YearMonth.of(2027, 1));
        rent.change(TransactionType.EXPENSE, "Aluguel", 100, null, UUID.randomUUID(), 31, true);

        assertThat(rent.dueDate(YearMonth.of(2027, 2))).isEqualTo(LocalDate.of(2027, 2, 28));
        assertThat(rent.appliesTo(YearMonth.of(2027, 1))).isTrue();
        assertThat(rent.appliesTo(YearMonth.of(2026, 12))).isFalse();

        rent.change(TransactionType.EXPENSE, "Aluguel", 100, null, UUID.randomUUID(), 31, false);
        assertThat(rent.appliesTo(YearMonth.of(2027, 1))).isFalse();
    }

    @Test
    void goalPlanUsesOnlyIntegersAndRoundsTheMonthlyAmountUp() {
        GoalPlan plan = GoalPlan.of(100, 1000, LocalDate.of(2027, 2, 1), TODAY);
        assertThat(plan.progress()).isEqualTo(10);
        assertThat(plan.remainingCents()).isEqualTo(900);
        // dezembro, janeiro e fevereiro
        assertThat(plan.monthlyNeededCents()).isEqualTo(300);
        assertThat(GoalPlan.of(0, 1000, LocalDate.of(2027, 2, 1), TODAY).monthlyNeededCents()).isEqualTo(334);

        // 99,9% ainda não é 100%.
        assertThat(GoalPlan.of(999, 1000, null, TODAY)).isEqualTo(new GoalPlan(99, 1, null));
        assertThat(GoalPlan.of(2000, 1000, TODAY, TODAY)).isEqualTo(new GoalPlan(100, 0, null));
        assertThat(GoalPlan.of(-50, 1000, TODAY.minusDays(1), TODAY)).isEqualTo(new GoalPlan(0, 1000, null));
    }

    @Test
    void refusesAnUnknownTransactionType() {
        assertThat(TransactionType.fromValue(null)).isNull();
        assertThat(TransactionType.fromValue("expense")).isEqualTo(TransactionType.EXPENSE);
        assertThatThrownBy(() -> TransactionType.fromValue("EXPENSE")).isInstanceOf(InvalidRequestException.class);
    }
}
