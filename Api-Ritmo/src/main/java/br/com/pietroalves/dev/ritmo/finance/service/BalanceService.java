package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.finance.model.FinanceAccount;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceTransactionRepository;
import br.com.pietroalves.dev.ritmo.finance.repository.TypeTotal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O saldo das contas, sempre calculado a partir dos lançamentos. */
@Service
public class BalanceService {

    private final FinanceTransactionRepository transactions;

    public BalanceService(FinanceTransactionRepository transactions) {
        this.transactions = transactions;
    }

    /**
     * Saldo de uma conta e, em investimento, o valor atual.
     *
     * @param balanceCents      saldo inicial mais os lançamentos
     * @param currentValueCents igual ao saldo fora de investimento
     */
    public record Balance(long balanceCents, long currentValueCents) {}

    /** O saldo de cada uma das contas do usuário. */
    @Transactional(readOnly = true)
    public Map<UUID, Balance> of(UUID userId, List<FinanceAccount> accounts) {
        Map<UUID, Long> moved = new HashMap<>();
        for (TypeTotal total : transactions.totalsByAccount(userId)) {
            long signed = total.type() == TransactionType.INCOME ? total.cents() : -total.cents();
            moved.merge(total.key(), signed, Math::addExact);
        }
        for (TypeTotal total : transactions.totalsReceivedByTransfer(userId)) {
            moved.merge(total.key(), total.cents(), Math::addExact);
        }
        Map<UUID, Balance> balances = new HashMap<>();
        for (FinanceAccount account : accounts) {
            long balance = Math.addExact(account.getInitialBalanceCents(), moved.getOrDefault(account.getId(), 0L));
            long value = account.getValuedOn() == null
                    ? balance
                    : account.currentValue(
                            balance,
                            transactions.touchingAccountSince(userId, account.getId(), account.getValuedOn()));
            balances.put(account.getId(), new Balance(balance, value));
        }
        return balances;
    }
}
