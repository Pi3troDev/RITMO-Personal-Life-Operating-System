package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.Fast;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code fasts}, sempre filtrado pelo dono. */
public interface FastRepository extends JpaRepository<Fast, UUID> {

    List<Fast> findByUserIdOrderByStartedAtDesc(UUID userId);

    Optional<Fast> findByIdAndUserId(UUID id, UUID userId);

    Optional<Fast> findByUserIdAndEndedAtIsNull(UUID userId);

    long countByUserId(UUID userId);
}
