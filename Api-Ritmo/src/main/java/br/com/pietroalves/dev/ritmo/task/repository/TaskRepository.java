package br.com.pietroalves.dev.ritmo.task.repository;

import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.Task;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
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

    List<Task> findByUserIdAndGoalIdIn(UUID userId, Collection<UUID> goalIds);

    /** Maior posição dentro de uma coluna (null se a coluna está vazia). */
    /** Tarefas com horário agendado em [from, to). */
    @Query("select t from Task t where t.userId = :userId and t.scheduledStart >= :from and t.scheduledStart < :to")
    List<Task> findScheduledBetween(
            @Param("userId") UUID userId, @Param("from") Instant from, @Param("to") Instant to);

    /** O que interessa a um dia: prazo, horário ou conclusão nele, o foco e, se pedido, as atrasadas. */
    @Query("select t from Task t where t.userId = :userId and (t.dueDate = :day"
            + " or (t.scheduledStart >= :from and t.scheduledStart < :to)"
            + " or (t.completedAt >= :from and t.completedAt < :to)"
            + " or (:withOverdue = true and t.dueDate < :day and t.status <> :done)"
            + " or t.id in :focus)")
    List<Task> findForDay(
            @Param("userId") UUID userId,
            @Param("day") LocalDate day,
            @Param("from") Instant from,
            @Param("to") Instant to,
            @Param("withOverdue") boolean withOverdue,
            @Param("done") StatusCategory done,
            @Param("focus") Collection<UUID> focus);

    /** Quantas tarefas cada projeto do usuário tem em cada status (uma consulta só para todos). */
    @Query("select t.projectId as projectId, t.status as status, count(t) as total from Task t "
            + "where t.userId = :userId and t.projectId is not null group by t.projectId, t.status")
    List<ProjectTaskCount> countByProject(@Param("userId") UUID userId);

    /** Uma linha de {@link #countByProject}. */
    interface ProjectTaskCount {
        UUID getProjectId();

        StatusCategory getStatus();

        long getTotal();
    }

    @Query("select max(t.position) from Task t where t.columnId = :columnId")
    Double maxPosition(@Param("columnId") UUID columnId);
}
