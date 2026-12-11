package br.com.pietroalves.dev.ritmo.task;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code tasks}. A busca com filtros usa {@link TaskSpecifications}. */
public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {

    Optional<Task> findByIdAndUserId(UUID id, UUID userId);

    /** Maior posição dentro de uma coluna (null se a coluna está vazia). */
    /** Tarefas com horário agendado em [from, to). */
    @Query("select t from Task t where t.userId = :userId and t.scheduledStart >= :from and t.scheduledStart < :to")
    List<Task> findScheduledBetween(
            @Param("userId") UUID userId, @Param("from") Instant from, @Param("to") Instant to);

    @Query("select max(t.position) from Task t where t.columnId = :columnId")
    Double maxPosition(@Param("columnId") UUID columnId);
}
