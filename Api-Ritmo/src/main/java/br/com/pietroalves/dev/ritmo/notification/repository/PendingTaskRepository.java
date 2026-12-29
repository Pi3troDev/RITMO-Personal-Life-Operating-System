package br.com.pietroalves.dev.ritmo.notification.repository;

import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.Task;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/** Leitura, sem escrita, das tarefas que merecem aviso. */
public interface PendingTaskRepository extends Repository<Task, UUID> {

    @Query("select t from Task t where t.userId = :userId and t.dueDate <= :day and t.status <> :done"
            + " order by t.dueDate desc, t.title")
    List<Task> findDueUntil(
            @Param("userId") UUID userId,
            @Param("day") LocalDate day,
            @Param("done") StatusCategory done,
            Limit limit);
}
