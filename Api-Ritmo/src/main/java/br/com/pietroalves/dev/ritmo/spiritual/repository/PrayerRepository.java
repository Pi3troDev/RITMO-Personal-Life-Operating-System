package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.Prayer;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code prayer_requests}, sempre filtrado pelo dono. */
public interface PrayerRepository extends JpaRepository<Prayer, UUID> {

    List<Prayer> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

    Optional<Prayer> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
