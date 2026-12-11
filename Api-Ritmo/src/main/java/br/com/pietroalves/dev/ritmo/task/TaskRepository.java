package br.com.pietroalves.dev.ritmo.task;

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
    @Query("select max(t.position) from Task t where t.columnId = :columnId")
    Double maxPosition(@Param("columnId") UUID columnId);
}
