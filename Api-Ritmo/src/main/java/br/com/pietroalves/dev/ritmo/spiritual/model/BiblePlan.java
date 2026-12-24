package br.com.pietroalves.dev.ritmo.spiritual.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A meta de leitura de uma pessoa: o que ler e até quando. */
@Entity
@Table(name = "bible_plans")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BiblePlan {

    @Id
    private UUID userId;

    private BiblePlanScope scope;

    private LocalDate targetDate;

    public BiblePlan(UUID userId) {
        this.userId = userId;
    }

    public void change(BiblePlanScope newScope, LocalDate newTargetDate) {
        this.scope = newScope;
        this.targetDate = newTargetDate;
    }
}
