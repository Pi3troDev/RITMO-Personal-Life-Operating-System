package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.finance.dto.BudgetRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.BudgetResponse;
import br.com.pietroalves.dev.ritmo.finance.model.Budget;
import br.com.pietroalves.dev.ritmo.finance.model.CategoryKind;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.repository.BudgetRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceTransactionRepository;
import java.time.YearMonth;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O planejamento do mês: quanto gastar em cada categoria. */
@Service
public class BudgetService {

    private final BudgetRepository budgets;
    private final FinanceTransactionRepository transactions;
    private final CategoryService categories;
    private final FinanceCalendar calendar;

    public BudgetService(
            BudgetRepository budgets,
            FinanceTransactionRepository transactions,
            CategoryService categories,
            FinanceCalendar calendar) {
        this.budgets = budgets;
        this.transactions = transactions;
        this.categories = categories;
        this.calendar = calendar;
    }

    /** Cria ou troca o planejado. */
    @Transactional
    public BudgetResponse save(UUID userId, BudgetRequest request) {
        YearMonth month = calendar.month(userId, request.month());
        if (categories.require(userId, request.categoryId()).getKind() != CategoryKind.EXPENSE) {
            throw new InvalidRequestException("Só dá para planejar categorias de saída.");
        }
        Budget budget = budgets
                .findByUserIdAndCategoryIdAndMonth(userId, request.categoryId(), month.atDay(1))
                .orElseGet(() -> new Budget(userId, request.categoryId(), month.atDay(1)));
        budget.limit(request.limitCents());
        budgets.saveAndFlush(budget);
        long spent = transactions.totalsByCategory(userId, month.atDay(1), month.atEndOfMonth()).stream()
                .filter(t -> t.type() == TransactionType.EXPENSE && request.categoryId().equals(t.key()))
                .mapToLong(t -> t.cents())
                .sum();
        return new BudgetResponse(request.categoryId(), month.toString(), budget.getLimitCents(), spent);
    }

    @Transactional
    public void delete(UUID userId, UUID categoryId, String month) {
        YearMonth period = calendar.month(userId, month);
        categories.require(userId, categoryId);
        budgets.delete(budgets
                .findByUserIdAndCategoryIdAndMonth(userId, categoryId, period.atDay(1))
                .orElseThrow(() -> new ResourceNotFoundException("Não há planejamento neste mês.")));
    }
}
