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

/** Um lançamento. O valor é sempre positivo; o tipo diz o sentido. */
@Entity
@Table(name = "finance_transactions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FinanceTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private TransactionType type;

    private String description;

    private long amountCents;

    private LocalDate occurredOn;

    private UUID categoryId;

    private UUID accountId;

    private UUID toAccountId;

    private String note;

    private UUID recurrenceId;

    private LocalDate recurrenceMonth;

    @CreationTimestamp
    private Instant createdAt;

    public FinanceTransaction(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro. Transferência não tem categoria; os outros tipos não têm destino. */
    public void change(
            TransactionType newType,
            String newDescription,
            long cents,
            LocalDate date,
            UUID category,
            UUID account,
            UUID toAccount,
            String newNote) {
        this.type = newType;
        this.description = newDescription.strip();
        this.amountCents = cents;
        this.occurredOn = date;
        this.categoryId = newType == TransactionType.TRANSFER ? null : category;
        this.accountId = account;
        this.toAccountId = newType == TransactionType.TRANSFER ? toAccount : null;
        this.note = newNote == null || newNote.isBlank() ? null : newNote.strip();
    }

    /** Marca que este lançamento paga a conta fixa naquele mês. */
    public void paysRecurrence(UUID recurrence, LocalDate firstDayOfMonth) {
        this.recurrenceId = recurrence;
        this.recurrenceMonth = firstDayOfMonth;
    }

    /** Quanto este lançamento soma (positivo) ou tira (negativo) da conta. */
    public long effectOn(UUID account) {
        if (account.equals(toAccountId)) {
            return amountCents;
        }
        if (!account.equals(accountId)) {
            return 0;
        }
        return type == TransactionType.INCOME ? amountCents : -amountCents;
    }

    /** Se é posterior ao momento em que um investimento foi avaliado. */
    public boolean happenedAfter(LocalDate day, Instant instant) {
        return occurredOn.isAfter(day) || occurredOn.equals(day) && createdAt.isAfter(instant);
    }
}
