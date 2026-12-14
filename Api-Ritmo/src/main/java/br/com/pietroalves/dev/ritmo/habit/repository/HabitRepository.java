package br.com.pietroalves.dev.ritmo.habit.repository;

import br.com.pietroalves.dev.ritmo.habit.model.Habit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code habits}, sempre filtrado pelo dono. */
public interface HabitRepository extends JpaRepository<Habit, UUID> {

    List<Habit> findByUserIdOrderByCreatedAt(UUID userId);

    Optional<Habit> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
