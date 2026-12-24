package br.com.pietroalves.dev.ritmo.finance.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Quanto se planeja gastar em uma categoria num mês (guardado como o dia 1). */
@Entity
@Table(name = "finance_budgets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Budget {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID categoryId;

    private LocalDate month;

    private long limitCents;

    public Budget(UUID userId, UUID categoryId, LocalDate month) {
        this.userId = userId;
        this.categoryId = categoryId;
        this.month = month;
    }

    public void limit(long cents) {
        this.limitCents = cents;
    }
}
