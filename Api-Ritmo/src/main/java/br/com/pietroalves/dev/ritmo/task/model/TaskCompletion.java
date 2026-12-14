package br.com.pietroalves.dev.ritmo.task.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O registro de que uma tarefa foi concluída. Continua existindo se a tarefa for excluída. */
@Entity
@Table(name = "task_completions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TaskCompletion {

    @Id
    private UUID taskId;

    private UUID userId;

    private UUID areaId;

    private Instant completedAt;

    private Integer minutes;

    public TaskCompletion(UUID taskId, UUID userId) {
        this.taskId = taskId;
        this.userId = userId;
    }

    /** Copia da tarefa o que interessa ao histórico. */
    public void copyFrom(Task task) {
        this.areaId = task.getAreaId();
        this.completedAt = task.getCompletedAt();
        this.minutes = task.getEstimateMinutes();
    }
}
