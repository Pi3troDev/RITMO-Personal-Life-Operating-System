package br.com.pietroalves.dev.ritmo.finance.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Uma conta (ou entrada) fixa, que se repete todo mês. Nada é lançado sozinho: a pessoa confirma. */
@Entity
@Table(name = "finance_recurrences")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Recurrence {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private TransactionType type;

    private String description;

    private long amountCents;

    private UUID categoryId;

    private UUID accountId;

    private int dayOfMonth;

    private boolean active;

    private LocalDate startsOn;

    @CreationTimestamp
    private Instant createdAt;

    public Recurrence(UUID userId, YearMonth startsOn) {
        this.userId = userId;
        this.startsOn = startsOn.atDay(1);
    }

    /** Aplica o formulário. */
    public void change(
            TransactionType newType,
            String newDescription,
            long cents,
            UUID category,
            UUID account,
            int day,
            boolean nowActive) {
        this.type = newType;
        this.description = newDescription.strip();
        this.amountCents = cents;
        this.categoryId = category;
        this.accountId = account;
        this.dayOfMonth = day;
        this.active = nowActive;
    }

    /** O vencimento no mês; dia 31 num mês curto cai no último dia. */
    public LocalDate dueDate(YearMonth month) {
        return month.atDay(Math.min(dayOfMonth, month.lengthOfMonth()));
    }

    /** Se vale naquele mês. */
    public boolean appliesTo(YearMonth month) {
        return active && !month.isBefore(YearMonth.from(startsOn));
    }
}
