package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.finance.dto.AccountResponse;
import br.com.pietroalves.dev.ritmo.finance.dto.BudgetResponse;
import br.com.pietroalves.dev.ritmo.finance.dto.CategoryResponse;
import br.com.pietroalves.dev.ritmo.finance.dto.OverviewResponse;
import br.com.pietroalves.dev.ritmo.finance.model.AccountKind;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.repository.BudgetRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.DayTotal;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceTransactionRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.TypeTotal;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A visão geral: saldos de hoje, entradas e saídas do mês, categorias e os últimos meses. */
@Service
public class OverviewService {

    static final int MONTHS = 6;

    private final FinanceTransactionRepository transactions;
    private final BudgetRepository budgets;
    private final AccountService accounts;
    private final CategoryService categories;
    private final FinanceCalendar calendar;

    public OverviewService(
            FinanceTransactionRepository transactions,
            BudgetRepository budgets,
            AccountService accounts,
            CategoryService categories,
            FinanceCalendar calendar) {
        this.transactions = transactions;
        this.budgets = budgets;
        this.accounts = accounts;
        this.categories = categories;
        this.calendar = calendar;
    }

    @Transactional(readOnly = true)
    public OverviewResponse overview(UUID userId, String month) {
        YearMonth period = calendar.month(userId, month);
        List<AccountResponse> all = accounts.list(userId);
        long available = sum(all, a -> !a.isReserved());
        long reserved = sum(all, a -> a.kind() == AccountKind.RESERVE);
        long invested = sum(all, a -> a.kind() == AccountKind.INVESTMENT);

        long opening = all.stream().mapToLong(AccountResponse::initialBalanceCents).sum();
        for (TypeTotal total : transactions.totalsBefore(userId, period.atDay(1))) {
            if (total.type() == TransactionType.INCOME) {
                opening += total.cents();
            } else if (total.type() == TransactionType.EXPENSE) {
                opening -= total.cents();
            }
        }

        List<OverviewResponse.MonthFlow> monthly = monthly(userId, period);
        OverviewResponse.MonthFlow current = monthly.getLast();

        Map<UUID, Long> spent = transactions.totalsByCategory(userId, period.atDay(1), period.atEndOfMonth()).stream()
                .filter(t -> t.type() == TransactionType.EXPENSE && t.key() != null)
                .collect(Collectors.toMap(TypeTotal::key, TypeTotal::cents));

        return new OverviewResponse(
                period.toString(),
                available + reserved + invested,
                available,
                reserved,
                invested,
                opening,
                current.incomeCents(),
                current.expenseCents(),
                byCategory(userId, spent, current.expenseCents()),
                monthly,
                budgets.findByUserIdAndMonth(userId, period.atDay(1)).stream()
                        .map(b -> new BudgetResponse(
                                b.getCategoryId(),
                                period.toString(),
                                b.getLimitCents(),
                                spent.getOrDefault(b.getCategoryId(), 0L)))
                        .toList());
    }

    private static long sum(List<AccountResponse> all, Predicate<AccountResponse> filter) {
        return all.stream().filter(filter).mapToLong(AccountResponse::currentValueCents).sum();
    }

    private List<OverviewResponse.MonthFlow> monthly(UUID userId, YearMonth last) {
        YearMonth first = last.minusMonths(MONTHS - 1L);
        List<DayTotal> days = transactions.totalsByDay(userId, first.atDay(1), last.atEndOfMonth());
        List<OverviewResponse.MonthFlow> flows = new ArrayList<>();
        for (YearMonth month = first; !month.isAfter(last); month = month.plusMonths(1)) {
            flows.add(new OverviewResponse.MonthFlow(
                    month.toString(),
                    total(days, month, TransactionType.INCOME),
                    total(days, month, TransactionType.EXPENSE)));
        }
        return flows;
    }

    private static long total(List<DayTotal> days, YearMonth month, TransactionType type) {
        return days.stream()
                .filter(d -> d.type() == type && YearMonth.from(d.date()).equals(month))
                .mapToLong(DayTotal::cents)
                .sum();
    }

    /** Do maior para o menor; o que não tem categoria entra como uma linha própria. */
    private List<OverviewResponse.CategoryAmount> byCategory(UUID userId, Map<UUID, Long> spent, long expense) {
        Map<UUID, String> names = categories.list(userId).stream()
                .collect(Collectors.toMap(CategoryResponse::id, CategoryResponse::name));
        List<OverviewResponse.CategoryAmount> amounts = new ArrayList<>();
        spent.forEach((id, cents) -> amounts.add(new OverviewResponse.CategoryAmount(id, names.get(id), cents)));
        long uncategorized = expense - spent.values().stream().mapToLong(Long::longValue).sum();
        if (uncategorized > 0) {
            amounts.add(new OverviewResponse.CategoryAmount(null, "Sem categoria", uncategorized));
        }
        amounts.sort(Comparator.comparingLong(OverviewResponse.CategoryAmount::amountCents).reversed());
        return amounts;
    }
}
