package br.com.pietroalves.dev.ritmo.review.model;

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

/** A reflexão de um período e, depois de concluída, o retrato dos números dele. */
@Entity
@Table(name = "reviews")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private ReviewType type;

    private LocalDate periodStart;

    private LocalDate periodEnd;

    private String wentWell = "";

    private String improve = "";

    private String nextFocus = "";

    /** Retrato em JSON; nulo enquanto é rascunho. */
    private String metrics;

    private Instant completedAt;

    private Instant updatedAt;

    public Review(UUID userId, ReviewType type, ReviewPeriod period) {
        this.userId = userId;
        this.type = type;
        this.periodStart = period.start();
        this.periodEnd = period.end();
    }

    public ReviewPeriod period() {
        return new ReviewPeriod(periodStart, periodEnd);
    }

    public boolean isCompleted() {
        return completedAt != null;
    }

    public void write(String wentWell, String improve, String nextFocus, Instant now) {
        this.wentWell = wentWell;
        this.improve = improve;
        this.nextFocus = nextFocus;
        this.updatedAt = now;
    }

    /** Congela os números: a partir daqui, editar dados antigos não muda esta revisão. */
    public void complete(String snapshot, Instant now) {
        this.metrics = snapshot;
        this.completedAt = now;
    }

    /** Volta a ser rascunho, com os números calculados na hora. */
    public void reopen() {
        this.metrics = null;
        this.completedAt = null;
    }
}
