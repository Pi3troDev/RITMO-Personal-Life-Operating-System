package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.english.dto.CardRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Um cartão de vocabulário, com o estado da revisão espaçada. */
@Entity
@Table(name = "english_cards")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EnglishCard {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private CardKind kind;

    private String term;

    private String meaning;

    private String example;

    private String note;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> tags;

    private BigDecimal ease;

    private int intervalDays;

    private int reps;

    private int lapses;

    private LocalDate dueOn;

    private LocalDate lastReviewedOn;

    @CreationTimestamp
    private Instant createdAt;

    /**
     * Um cartão novo: sem revisões e para revisar já.
     *
     * @param today o dia de hoje no fuso do usuário
     */
    public EnglishCard(UUID userId, LocalDate today) {
        this.userId = userId;
        restore(CardScheduler.initial(today));
    }

    /** Aplica os campos editáveis. O estado da revisão não muda por aqui. */
    public void change(CardRequest request) {
        this.kind = request.kind();
        this.term = request.term().strip();
        this.meaning = request.meaning().strip();
        this.example = TextDefaults.orEmpty(request.example());
        this.note = TextDefaults.orEmpty(request.note());
        this.tags = TextDefaults.stripped(request.tags());
    }

    /** O estado de revisão de agora. */
    public CardState state() {
        return new CardState(ease, intervalDays, reps, lapses, dueOn);
    }

    /** Aplica uma revisão feita no dia {@code date}. */
    public void review(ReviewGrade grade, LocalDate date) {
        restore(CardScheduler.schedule(state(), grade, date));
        this.lastReviewedOn = date;
    }

    /** Dominado: o intervalo já passou de três semanas. */
    public boolean isMastered() {
        return intervalDays >= CardState.MASTERED_AFTER_DAYS;
    }

    private void restore(CardState state) {
        this.ease = state.ease();
        this.intervalDays = state.intervalDays();
        this.reps = state.reps();
        this.lapses = state.lapses();
        this.dueOn = state.dueOn();
    }
}
