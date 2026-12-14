package br.com.pietroalves.dev.ritmo.habit.repository;

import br.com.pietroalves.dev.ritmo.habit.model.HabitSchedule;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code habit_schedules}. */
public interface HabitScheduleRepository extends JpaRepository<HabitSchedule, HabitSchedule.Key> {

    List<HabitSchedule> findByHabitIdIn(Collection<UUID> habitIds);
}
