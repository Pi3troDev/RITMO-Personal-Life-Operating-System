package br.com.pietroalves.dev.ritmo.health.repository;

import br.com.pietroalves.dev.ritmo.health.model.Meal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code meals}. */
public interface MealRepository extends JpaRepository<Meal, UUID> {

    Optional<Meal> findByIdAndUserId(UUID id, UUID userId);

    List<Meal> findByUserIdAndEatenOnBetweenOrderByEatenOnDescCreatedAtAsc(UUID userId, LocalDate from, LocalDate to);

    long countByUserIdAndEatenOn(UUID userId, LocalDate eatenOn);
}
