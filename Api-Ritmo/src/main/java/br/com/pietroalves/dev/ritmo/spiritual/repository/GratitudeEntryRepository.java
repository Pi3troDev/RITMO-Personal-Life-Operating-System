package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.GratitudeEntry;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code gratitude_entries}, sempre filtrado pelo dono. */
public interface GratitudeEntryRepository extends JpaRepository<GratitudeEntry, UUID> {

    List<GratitudeEntry> findTop200ByUserIdOrderByDayDescCreatedAtDesc(UUID userId);

    Optional<GratitudeEntry> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
