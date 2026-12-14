package br.com.pietroalves.dev.ritmo.task.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/**
 * Tarefa. É um modelo "rico": as regras que dependem só dela (status vindo da coluna, data de
 * conclusão) vivem aqui, em vez de espalhadas pelos services.
 */
@Entity
@Table(name = "tasks")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID boardId;

    private UUID columnId;

    private UUID areaId;

    private UUID projectId;

    private UUID goalId;

    private String title;

    private String description;

    private StatusCategory status;

    private Priority priority = Priority.NONE;

    private double position;

    private LocalDate dueDate;

    private Instant scheduledStart;

    private Integer estimateMinutes;

    private int spentMinutes;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> tags = new ArrayList<>();

    private String notes;

    private Instant completedAt;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    /** Vincula a um projeto (ou desvincula, com {@code null}). Quem confere o dono é o service. */
    public void assignTo(UUID project) {
        this.projectId = project;
    }

    /** Vincula a um objetivo (ou desvincula, com {@code null}). Quem confere o dono é o service. */
    public void linkToGoal(UUID goal) {
        this.goalId = goal;
    }

    /** Cria uma tarefa já posicionada em uma coluna. */
    public Task(UUID userId, String title, BoardColumn column, double position, Instant now) {
        this.userId = userId;
        this.title = title;
        moveTo(column, position, now);
    }

    /** Atualiza os dados editáveis (não mexe na coluna: para isso existe {@link #moveTo}). */
    public void update(
            String title,
            String description,
            Priority priority,
            UUID areaId,
            LocalDate dueDate,
            Instant scheduledStart,
            Integer estimateMinutes,
            List<String> tags,
            String notes) {
        this.title = title;
        this.description = description;
        this.priority = priority == null ? Priority.NONE : priority;
        this.areaId = areaId;
        this.dueDate = dueDate;
        this.scheduledStart = scheduledStart;
        this.estimateMinutes = estimateMinutes;
        this.tags = new ArrayList<>(tags);
        this.notes = notes;
    }

    /**
     * Coloca a tarefa em uma coluna. O status passa a ser o da coluna; ao chegar em "concluído"
     * guardamos o momento, e ao sair dele a data some.
     */
    public void moveTo(BoardColumn column, double position, Instant now) {
        this.boardId = column.getBoardId();
        this.columnId = column.getId();
        this.status = column.getStatusCategory();
        this.position = position;
        if (status == StatusCategory.DONE) {
            if (completedAt == null) {
                completedAt = now;
            }
        } else {
            completedAt = null;
        }
    }
}
