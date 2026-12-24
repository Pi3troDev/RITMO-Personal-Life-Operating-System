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

/** Quanto guardar e até quando. */
@Entity
@Table(name = "finance_goals")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FinanceGoal {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String name;

    private long targetCents;

    private LocalDate targetDate;

    private UUID accountId;

    private long savedCents;

    @CreationTimestamp
    private Instant createdAt;

    public FinanceGoal(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário. Com conta ligada, o valor informado à mão não é usado. */
    public void change(String newName, long target, LocalDate date, UUID account, long saved) {
        this.name = newName.strip();
        this.targetCents = target;
        this.targetDate = date;
        this.accountId = account;
        this.savedCents = account == null ? saved : 0;
    }
}
