package br.com.pietroalves.dev.ritmo.health.repository;

import br.com.pietroalves.dev.ritmo.health.model.WaterDay;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code water_days}. */
public interface WaterDayRepository extends JpaRepository<WaterDay, UUID> {

    Optional<WaterDay> findByUserIdAndDrankOn(UUID userId, LocalDate drankOn);

    List<WaterDay> findByUserIdAndDrankOnBetween(UUID userId, LocalDate from, LocalDate to);

    /**
     * Soma (ou tira) água do dia em um único comando, para dois toques seguidos não se perderem. O total
     * fica sempre entre 0 e {@code max}.
     */
    @Modifying(clearAutomatically = true)
    @Query(
            value = """
                    INSERT INTO water_days (user_id, drank_on, total_ml)
                    VALUES (:userId, :day, GREATEST(0, LEAST(:max, :delta)))
                    ON CONFLICT (user_id, drank_on)
                    DO UPDATE SET total_ml = GREATEST(0, LEAST(:max, water_days.total_ml + :delta))
                    """,
            nativeQuery = true)
    void add(
            @Param("userId") UUID userId,
            @Param("day") LocalDate day,
            @Param("delta") int delta,
            @Param("max") int max);
}
