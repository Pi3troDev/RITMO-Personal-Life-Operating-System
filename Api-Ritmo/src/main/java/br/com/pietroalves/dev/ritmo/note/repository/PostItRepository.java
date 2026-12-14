package br.com.pietroalves.dev.ritmo.note.repository;

import br.com.pietroalves.dev.ritmo.note.model.PostIt;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code post_its}. Toda busca filtra pelo dono. */
public interface PostItRepository extends JpaRepository<PostIt, UUID> {

    /** Fixados primeiro; dentro de cada grupo, os mais novos antes. */
    List<PostIt> findByUserIdOrderByPinnedDescCreatedAtDesc(UUID userId);

    Optional<PostIt> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
