package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.finance.dto.AccountRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.AccountResponse;
import br.com.pietroalves.dev.ritmo.finance.model.AccountKind;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceAccount;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceAccountRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceGoalRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceTransactionRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.RecurrenceRepository;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As contas do usuário. O que é de outra pessoa é tratado como inexistente. */
@Service
public class AccountService {

    static final int MAX_PER_USER = 30;

    private final FinanceAccountRepository accounts;
    private final FinanceTransactionRepository transactions;
    private final RecurrenceRepository recurrences;
    private final FinanceGoalRepository goals;
    private final BalanceService balances;
    private final FinanceCalendar calendar;

    public AccountService(
            FinanceAccountRepository accounts,
            FinanceTransactionRepository transactions,
            RecurrenceRepository recurrences,
            FinanceGoalRepository goals,
            BalanceService balances,
            FinanceCalendar calendar) {
        this.accounts = accounts;
        this.transactions = transactions;
        this.recurrences = recurrences;
        this.goals = goals;
        this.balances = balances;
        this.calendar = calendar;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> list(UUID userId) {
        return respond(userId, accounts.findByUserIdOrderByCreatedAtAscIdAsc(userId));
    }

    @Transactional
    public AccountResponse create(UUID userId, AccountRequest request) {
        if (accounts.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " contas.");
        }
        FinanceAccount account = new FinanceAccount(userId);
        apply(account, request);
        return respondOne(userId, accounts.saveAndFlush(account));
    }

    @Transactional
    public AccountResponse update(UUID userId, UUID accountId, AccountRequest request) {
        FinanceAccount account = require(userId, accountId);
        apply(account, request);
        if (!account.isReserved() && goals.findByUserIdAndAccountId(userId, accountId).isPresent()) {
            throw new ConflictException("Há uma meta ligada a esta conta. Desligue a meta antes de mudar o tipo.");
        }
        return respondOne(userId, account);
    }

    /** Guarda quanto um investimento vale hoje. */
    @Transactional
    public AccountResponse informValue(UUID userId, UUID accountId, long cents) {
        FinanceAccount account = require(userId, accountId);
        if (account.getKind() != AccountKind.INVESTMENT) {
            throw new InvalidRequestException("Só investimentos têm valor atual informado.");
        }
        account.informValue(cents, calendar.today(userId), calendar.now());
        return respondOne(userId, account);
    }

    /** Só apaga conta sem histórico; com histórico, a saída é arquivar. */
    @Transactional
    public void delete(UUID userId, UUID accountId) {
        FinanceAccount account = require(userId, accountId);
        if (transactions.existsTouchingAccount(userId, accountId)
                || recurrences.existsByUserIdAndAccountId(userId, accountId)) {
            throw new ConflictException("Esta conta tem lançamentos ou contas fixas. Arquive em vez de excluir.");
        }
        accounts.delete(account);
    }

    /** Falha com 404 se a conta não existir ou não for do usuário. */
    FinanceAccount require(UUID userId, UUID accountId) {
        return accounts.findByIdAndUserId(accountId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conta não encontrada."));
    }

    private static void apply(FinanceAccount account, AccountRequest request) {
        account.change(
                request.name(),
                request.kind(),
                request.initialBalanceCents() == null ? 0 : request.initialBalanceCents(),
                Boolean.TRUE.equals(request.archived()));
    }

    private AccountResponse respondOne(UUID userId, FinanceAccount account) {
        return respond(userId, List.of(account)).getFirst();
    }

    private List<AccountResponse> respond(UUID userId, List<FinanceAccount> list) {
        Map<UUID, BalanceService.Balance> computed = balances.of(userId, list);
        return list.stream()
                .map(a -> new AccountResponse(
                        a.getId(),
                        a.getName(),
                        a.getKind(),
                        a.isReserved(),
                        a.getInitialBalanceCents(),
                        computed.get(a.getId()).balanceCents(),
                        computed.get(a.getId()).currentValueCents(),
                        a.getValuedOn(),
                        a.isArchived()))
                .toList();
    }
}
