package br.com.pietroalves.dev.ritmo.health.repository;

import br.com.pietroalves.dev.ritmo.health.model.WorkoutLog;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code workout_logs}. */
public interface WorkoutLogRepository extends JpaRepository<WorkoutLog, UUID> {

    Optional<WorkoutLog> findByIdAndUserId(UUID id, UUID userId);

    List<WorkoutLog> findByUserIdAndDoneOnBetweenOrderByDoneOnDescCreatedAtDesc(
            UUID userId, LocalDate from, LocalDate to);

    long countByUserIdAndDoneOn(UUID userId, LocalDate doneOn);
}
