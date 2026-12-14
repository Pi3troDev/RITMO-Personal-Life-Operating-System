package br.com.pietroalves.dev.ritmo.shortcut.repository;

import br.com.pietroalves.dev.ritmo.shortcut.model.Shortcut;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code shortcuts}. Toda busca filtra pelo dono. */
public interface ShortcutRepository extends JpaRepository<Shortcut, UUID> {

    List<Shortcut> findByUserIdOrderByCreatedAtAsc(UUID userId);

    Optional<Shortcut> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
