package br.com.pietroalves.dev.ritmo.finance.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Onde o dinheiro está. O saldo não é guardado aqui: é calculado pelos lançamentos. */
@Entity
@Table(name = "finance_accounts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FinanceAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String name;

    private AccountKind kind;

    private long initialBalanceCents;

    private boolean archived;

    private Long currentValueCents;

    private LocalDate valuedOn;

    private Instant valuedAt;

    @CreationTimestamp
    private Instant createdAt;

    public FinanceAccount(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário. Deixar de ser investimento descarta o valor informado. */
    public void change(String newName, AccountKind newKind, long initialCents, boolean nowArchived) {
        this.name = newName.strip();
        this.kind = newKind;
        this.initialBalanceCents = initialCents;
        this.archived = nowArchived;
        if (newKind != AccountKind.INVESTMENT) {
            this.currentValueCents = null;
            this.valuedOn = null;
            this.valuedAt = null;
        }
    }

    /** Quanto a pessoa diz que o investimento vale agora. */
    public void informValue(long cents, LocalDate today, Instant now) {
        this.currentValueCents = cents;
        this.valuedOn = today;
        this.valuedAt = now;
    }

    /** Dinheiro separado para um propósito: não entra no disponível para gastar. */
    public boolean isReserved() {
        return kind == AccountKind.RESERVE || kind == AccountKind.INVESTMENT;
    }

    /**
     * Valor atual de um investimento: o informado mais o que entrou (ou menos o que saiu) depois dele.
     * Sem valor informado, é o próprio saldo.
     *
     * @param balanceCents saldo calculado da conta
     * @param movements    lançamentos desta conta desde o dia da avaliação
     */
    public long currentValue(long balanceCents, Iterable<FinanceTransaction> movements) {
        if (currentValueCents == null) {
            return balanceCents;
        }
        long value = currentValueCents;
        for (FinanceTransaction movement : movements) {
            if (movement.happenedAfter(valuedOn, valuedAt)) {
                value = Math.addExact(value, movement.effectOn(id));
            }
        }
        return value;
    }
}
