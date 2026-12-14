package br.com.pietroalves.dev.ritmo.goal.model;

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

/** Uma etapa de um objetivo. */
@Entity
@Table(name = "goal_milestones")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GoalMilestone {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID goalId;

    private String title;

    private LocalDate dueDate;

    private Instant doneAt;

    private int position;

    public GoalMilestone(UUID goalId, String title, LocalDate dueDate, int position) {
        this.goalId = goalId;
        this.title = title.strip();
        this.dueDate = dueDate;
        this.position = position;
    }

    /** Campos nulos ficam como estão. Concluir de novo não muda a data da primeira vez. */
    public void change(String newTitle, LocalDate newDueDate, Boolean done, Instant now) {
        if (newTitle != null) {
            this.title = newTitle.strip();
        }
        if (newDueDate != null) {
            this.dueDate = newDueDate;
        }
        if (done != null) {
            this.doneAt = done ? (doneAt == null ? now : doneAt) : null;
        }
    }
}
