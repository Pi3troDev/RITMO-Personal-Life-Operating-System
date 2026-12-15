package br.com.pietroalves.dev.ritmo.dream.repository;

import br.com.pietroalves.dev.ritmo.dream.model.Dream;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code dreams}, sempre filtrado pelo dono. */
public interface DreamRepository extends JpaRepository<Dream, UUID> {

    List<Dream> findByUserIdOrderByCreatedAtAscIdAsc(UUID userId);

    List<Dream> findByUserIdAndAchievedAtIsNullOrderByCreatedAtAscIdAsc(UUID userId);

    Optional<Dream> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
