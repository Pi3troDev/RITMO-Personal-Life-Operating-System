package br.com.pietroalves.dev.ritmo.health.repository;

import br.com.pietroalves.dev.ritmo.health.model.WorkoutPlanDay;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code workout_plan_days}. */
public interface WorkoutPlanDayRepository extends JpaRepository<WorkoutPlanDay, UUID> {

    List<WorkoutPlanDay> findByUserIdOrderByWeekday(UUID userId);

    Optional<WorkoutPlanDay> findByUserIdAndWeekday(UUID userId, int weekday);

    /** Cria ou substitui o dia em um único comando, sem corrida entre dois pedidos iguais. */
    @Modifying(clearAutomatically = true)
    @Query(
            value = """
                    INSERT INTO workout_plan_days (user_id, weekday, title, type, details)
                    VALUES (:userId, :weekday, :title, :type, :details)
                    ON CONFLICT (user_id, weekday)
                    DO UPDATE SET title = EXCLUDED.title, type = EXCLUDED.type, details = EXCLUDED.details
                    """,
            nativeQuery = true)
    void upsert(
            @Param("userId") UUID userId,
            @Param("weekday") int weekday,
            @Param("title") String title,
            @Param("type") String type,
            @Param("details") String details);
}
