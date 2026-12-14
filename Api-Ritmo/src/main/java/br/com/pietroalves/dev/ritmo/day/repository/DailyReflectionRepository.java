package br.com.pietroalves.dev.ritmo.day.repository;

import br.com.pietroalves.dev.ritmo.day.model.DailyReflection;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code daily_reflections}. A chave já inclui o dono. */
public interface DailyReflectionRepository extends JpaRepository<DailyReflection, DailyReflection.Key> {

    List<DailyReflection> findByUserIdAndDayBetween(UUID userId, LocalDate from, LocalDate to);
}
