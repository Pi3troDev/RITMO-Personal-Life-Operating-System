package br.com.pietroalves.dev.ritmo.task.repository;

import br.com.pietroalves.dev.ritmo.task.model.TaskCompletion;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code task_completions}. */
public interface TaskCompletionRepository extends JpaRepository<TaskCompletion, UUID> {

    /** Conclusões do usuário em [from, to). */
    @Query("select c from TaskCompletion c where c.userId = :userId and c.completedAt >= :from "
            + "and c.completedAt < :to")
    List<TaskCompletion> findBetween(
            @Param("userId") UUID userId, @Param("from") Instant from, @Param("to") Instant to);
}
