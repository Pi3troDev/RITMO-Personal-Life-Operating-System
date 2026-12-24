package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.finance.dto.RecurrenceRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.RecurrenceResponse;
import br.com.pietroalves.dev.ritmo.finance.dto.TransactionRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.TransactionResponse;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceTransaction;
import br.com.pietroalves.dev.ritmo.finance.model.Recurrence;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceTransactionRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.RecurrenceRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As contas fixas do mês. Nada é lançado sozinho: a pessoa confirma quando pagou ou recebeu. */
@Service
public class RecurrenceService {

    static final int MAX_PER_USER = 50;

    private final RecurrenceRepository recurrences;
    private final FinanceTransactionRepository transactions;
    private final TransactionService launches;
    private final AccountService accounts;
    private final CategoryService categories;
    private final FinanceCalendar calendar;

    public RecurrenceService(
            RecurrenceRepository recurrences,
            FinanceTransactionRepository transactions,
            TransactionService launches,
            AccountService accounts,
            CategoryService categories,
            FinanceCalendar calendar) {
        this.recurrences = recurrences;
        this.transactions = transactions;
        this.launches = launches;
        this.accounts = accounts;
        this.categories = categories;
        this.calendar = calendar;
    }

    @Transactional(readOnly = true)
    public List<RecurrenceResponse> list(UUID userId, String month) {
        YearMonth period = calendar.month(userId, month);
        Map<UUID, UUID> paid = transactions.findByUserIdAndRecurrenceMonth(userId, period.atDay(1)).stream()
                .filter(t -> t.getRecurrenceId() != null)
                .collect(Collectors.toMap(FinanceTransaction::getRecurrenceId, FinanceTransaction::getId));
        return recurrences.findByUserIdOrderByDayOfMonthAscDescriptionAsc(userId).stream()
                .map(r -> RecurrenceResponse.from(r, period, paid.get(r.getId())))
                .toList();
    }

    @Transactional
    public RecurrenceResponse create(UUID userId, RecurrenceRequest request) {
        if (recurrences.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " contas fixas.");
        }
        YearMonth current = YearMonth.from(calendar.today(userId));
        Recurrence recurrence = new Recurrence(userId, current);
        apply(userId, recurrence, request);
        return RecurrenceResponse.from(recurrences.saveAndFlush(recurrence), current, null);
    }

    /** Muda o que vale daqui para a frente; o que já foi lançado não muda. */
    @Transactional
    public RecurrenceResponse update(UUID userId, UUID recurrenceId, RecurrenceRequest request) {
        Recurrence recurrence = require(userId, recurrenceId);
        apply(userId, recurrence, request);
        YearMonth current = YearMonth.from(calendar.today(userId));
        UUID paid = transactions.findByUserIdAndRecurrenceMonth(userId, current.atDay(1)).stream()
                .filter(t -> recurrenceId.equals(t.getRecurrenceId()))
                .map(FinanceTransaction::getId)
                .findFirst()
                .orElse(null);
        return RecurrenceResponse.from(recurrence, current, paid);
    }

    /** Apaga a conta fixa; os lançamentos já feitos ficam. */
    @Transactional
    public void delete(UUID userId, UUID recurrenceId) {
        recurrences.delete(require(userId, recurrenceId));
    }

    /** Lança a conta fixa de um mês, com a data do vencimento (ou hoje, se paga antes). */
    @Transactional
    public TransactionResponse launch(UUID userId, UUID recurrenceId, String month) {
        Recurrence recurrence = require(userId, recurrenceId);
        YearMonth period = calendar.month(userId, month);
        LocalDate today = calendar.today(userId);
        if (!recurrence.appliesTo(period) || period.isAfter(YearMonth.from(today))) {
            throw new InvalidRequestException("Esta conta fixa não pode ser lançada neste mês.");
        }
        if (transactions.existsByRecurrenceIdAndRecurrenceMonth(recurrenceId, period.atDay(1))) {
            throw new ConflictException("Esta conta fixa já foi lançada neste mês.");
        }
        LocalDate due = recurrence.dueDate(period);
        FinanceTransaction transaction = launches.add(userId, new TransactionRequest(
                recurrence.getType(),
                recurrence.getDescription(),
                recurrence.getAmountCents(),
                due.isAfter(today) ? today : due,
                recurrence.getCategoryId(),
                recurrence.getAccountId(),
                null,
                null));
        transaction.paysRecurrence(recurrenceId, period.atDay(1));
        transactions.flush();
        return TransactionResponse.from(transaction);
    }

    private void apply(UUID userId, Recurrence recurrence, RecurrenceRequest request) {
        if (request.type() == TransactionType.TRANSFER) {
            throw new InvalidRequestException("Conta fixa é entrada ou saída.");
        }
        accounts.require(userId, request.accountId());
        categories.requireMatching(userId, request.categoryId(), request.type());
        recurrence.change(
                request.type(),
                request.description(),
                request.amountCents(),
                request.categoryId(),
                request.accountId(),
                request.dayOfMonth(),
                !Boolean.FALSE.equals(request.active()));
    }

    private Recurrence require(UUID userId, UUID recurrenceId) {
        return recurrences.findByIdAndUserId(recurrenceId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conta fixa não encontrada."));
    }
}
