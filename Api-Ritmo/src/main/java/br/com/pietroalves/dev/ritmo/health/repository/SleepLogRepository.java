package br.com.pietroalves.dev.ritmo.health.repository;

import br.com.pietroalves.dev.ritmo.health.model.SleepLog;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code sleep_logs}. */
public interface SleepLogRepository extends JpaRepository<SleepLog, UUID> {

    Optional<SleepLog> findByUserIdAndWokeOn(UUID userId, LocalDate wokeOn);

    List<SleepLog> findByUserIdAndWokeOnBetween(UUID userId, LocalDate from, LocalDate to);

    /** Cria ou corrige a noite em um único comando. */
    @Modifying(clearAutomatically = true)
    @Query(
            value = """
                    INSERT INTO sleep_logs (user_id, woke_on, bed_time, wake_time, quality)
                    VALUES (:userId, :day, :bed, :wake, :quality)
                    ON CONFLICT (user_id, woke_on)
                    DO UPDATE SET bed_time = EXCLUDED.bed_time, wake_time = EXCLUDED.wake_time,
                                  quality = EXCLUDED.quality
                    """,
            nativeQuery = true)
    void upsert(
            @Param("userId") UUID userId,
            @Param("day") LocalDate day,
            @Param("bed") LocalTime bed,
            @Param("wake") LocalTime wake,
            @Param("quality") Integer quality);
}
