package br.com.pietroalves.dev.ritmo.health.model;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import java.time.Instant;
import java.time.LocalDate;
import org.hibernate.annotations.CreationTimestamp;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Um treino ou caminhada feitos. */
@Entity
@Table(name = "workout_logs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WorkoutLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate doneOn;

    private WorkoutType type;

    private String title;

    private int durationMinutes;

    private Integer distanceMeters;

    private Integer effort;

    private String notes;

    @CreationTimestamp
    private Instant createdAt;

    public WorkoutLog(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro. O título e as observações são aparados. */
    public void change(
            LocalDate date,
            WorkoutType newType,
            String newTitle,
            int minutes,
            Integer meters,
            Integer newEffort,
            String newNotes) {
        this.doneOn = date;
        this.type = newType;
        this.title = newTitle.strip();
        this.durationMinutes = minutes;
        this.distanceMeters = meters;
        this.effort = newEffort;
        this.notes = newNotes == null ? "" : newNotes.strip();
    }
}
