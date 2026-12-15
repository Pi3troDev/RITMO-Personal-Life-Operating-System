package br.com.pietroalves.dev.ritmo.devspace.repository;

import br.com.pietroalves.dev.ritmo.devspace.model.DevSkill;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code dev_skills}, sempre filtrado pelo dono. */
public interface DevSkillRepository extends JpaRepository<DevSkill, UUID> {

    List<DevSkill> findByUserIdOrderByCreatedAtAscIdAsc(UUID userId);

    Optional<DevSkill> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    boolean existsByUserIdAndCatalogKey(UUID userId, String catalogKey);

    boolean existsByUserIdAndCatalogKeyAndIdNot(UUID userId, String catalogKey, UUID id);
}
