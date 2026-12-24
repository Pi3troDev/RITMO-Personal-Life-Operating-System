package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.PrayerLog;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code prayer_logs}, sempre filtrado pelo dono. */
public interface PrayerLogRepository extends JpaRepository<PrayerLog, UUID> {

    List<PrayerLog> findTop100ByUserIdOrderByPrayedOnDescCreatedAtDesc(UUID userId);

    Optional<PrayerLog> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
