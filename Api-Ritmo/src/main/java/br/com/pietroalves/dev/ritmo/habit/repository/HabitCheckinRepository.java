package br.com.pietroalves.dev.ritmo.habit.repository;

import br.com.pietroalves.dev.ritmo.habit.model.HabitCheckin;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code habit_checkins}. Quem chama passa só hábitos do próprio usuário. */
public interface HabitCheckinRepository extends JpaRepository<HabitCheckin, HabitCheckin.Key> {

    List<HabitCheckin> findByHabitIdIn(Collection<UUID> habitIds);

    List<HabitCheckin> findByHabitIdInAndDayBetween(Collection<UUID> habitIds, LocalDate from, LocalDate to);
}
