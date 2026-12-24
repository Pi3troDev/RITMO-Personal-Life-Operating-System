package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.SavedVerse;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code saved_verses}, sempre filtrado pelo dono. */
public interface SavedVerseRepository extends JpaRepository<SavedVerse, UUID> {

    List<SavedVerse> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

    Optional<SavedVerse> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
