package br.com.pietroalves.dev.ritmo.devspace.repository;

import br.com.pietroalves.dev.ritmo.devspace.model.BugEntry;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code dev_bugs}, sempre filtrado pelo dono. */
public interface BugEntryRepository extends JpaRepository<BugEntry, UUID> {

    List<BugEntry> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

    Optional<BugEntry> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
