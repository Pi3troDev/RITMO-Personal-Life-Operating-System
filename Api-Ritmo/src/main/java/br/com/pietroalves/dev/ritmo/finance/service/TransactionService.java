package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.finance.dto.TransactionRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.TransactionResponse;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceAccount;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceTransaction;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceTransactionRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.TransactionSpecifications;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Entradas, saídas e transferências. Contas e categorias citadas precisam ser do próprio usuário. */
@Service
public class TransactionService {

    static final int MAX_PER_USER = 20_000;

    private static final Sort NEWEST_FIRST =
            Sort.by(Sort.Order.desc("occurredOn"), Sort.Order.desc("createdAt"), Sort.Order.desc("id"));

    private final FinanceTransactionRepository transactions;
    private final AccountService accounts;
    private final CategoryService categories;
    private final FinanceCalendar calendar;

    public TransactionService(
            FinanceTransactionRepository transactions,
            AccountService accounts,
            CategoryService categories,
            FinanceCalendar calendar) {
        this.transactions = transactions;
        this.accounts = accounts;
        this.categories = categories;
        this.calendar = calendar;
    }

    /** Os lançamentos de um mês (nulo = o atual), com filtros opcionais, do mais novo ao mais antigo. */
    @Transactional(readOnly = true)
    public List<TransactionResponse> list(
            UUID userId, String month, UUID accountId, UUID categoryId, TransactionType type) {
        YearMonth period = calendar.month(userId, month);
        if (accountId != null) {
            accounts.require(userId, accountId);
        }
        if (categoryId != null) {
            categories.require(userId, categoryId);
        }
        Specification<FinanceTransaction> filter = TransactionSpecifications.ownedBy(userId)
                .and(TransactionSpecifications.between(period.atDay(1), period.atEndOfMonth()))
                .and(TransactionSpecifications.touching(accountId))
                .and(TransactionSpecifications.inCategory(categoryId))
                .and(TransactionSpecifications.ofType(type));
        return transactions.findAll(filter, NEWEST_FIRST).stream()
                .map(TransactionResponse::from)
                .toList();
    }

    @Transactional
    public TransactionResponse create(UUID userId, TransactionRequest request) {
        return TransactionResponse.from(add(userId, request));
    }

    @Transactional
    public TransactionResponse update(UUID userId, UUID transactionId, TransactionRequest request) {
        FinanceTransaction transaction = require(userId, transactionId);
        apply(userId, transaction, request);
        return TransactionResponse.from(transaction);
    }

    @Transactional
    public void delete(UUID userId, UUID transactionId) {
        transactions.delete(require(userId, transactionId));
    }

    /** Valida e grava um lançamento novo. */
    FinanceTransaction add(UUID userId, TransactionRequest request) {
        if (transactions.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " lançamentos.");
        }
        FinanceTransaction transaction = new FinanceTransaction(userId);
        apply(userId, transaction, request);
        return transactions.saveAndFlush(transaction);
    }

    private void apply(UUID userId, FinanceTransaction transaction, TransactionRequest request) {
        requirePastDate(userId, request.date());
        requireUsable(userId, request.accountId(), transaction);
        if (request.type() == TransactionType.TRANSFER) {
            if (request.toAccountId() == null) {
                throw new InvalidRequestException("Escolha a conta de destino.");
            }
            if (request.toAccountId().equals(request.accountId())) {
                throw new InvalidRequestException("Origem e destino precisam ser contas diferentes.");
            }
            if (request.categoryId() != null) {
                throw new InvalidRequestException("Transferência não tem categoria.");
            }
            requireUsable(userId, request.toAccountId(), transaction);
        } else {
            if (request.toAccountId() != null) {
                throw new InvalidRequestException("Só transferência tem conta de destino.");
            }
            categories.requireMatching(userId, request.categoryId(), request.type());
        }
        transaction.change(
                request.type(),
                request.description(),
                request.amountCents(),
                request.date(),
                request.categoryId(),
                request.accountId(),
                request.toAccountId(),
                request.note());
    }

    /** O lançamento conta no saldo de hoje: não aceita data futura. */
    private void requirePastDate(UUID userId, LocalDate date) {
        if (date.isBefore(FinanceCalendar.FIRST_DAY) || date.isAfter(calendar.today(userId))) {
            throw new InvalidRequestException("A data precisa estar entre 2000 e hoje.");
        }
    }

    /** Conta arquivada não recebe lançamento novo, mas o antigo continua editável. */
    private void requireUsable(UUID userId, UUID accountId, FinanceTransaction current) {
        FinanceAccount account = accounts.require(userId, accountId);
        boolean alreadyUsed = accountId.equals(current.getAccountId()) || accountId.equals(current.getToAccountId());
        if (account.isArchived() && !alreadyUsed) {
            throw new InvalidRequestException("A conta está arquivada.");
        }
    }

    private FinanceTransaction require(UUID userId, UUID transactionId) {
        return transactions.findByIdAndUserId(transactionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Lançamento não encontrado."));
    }
}
