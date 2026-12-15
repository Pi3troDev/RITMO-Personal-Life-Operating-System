package br.com.pietroalves.dev.ritmo.devspace.repository;

import br.com.pietroalves.dev.ritmo.devspace.model.ProjectIdea;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code dev_ideas}, sempre filtrado pelo dono. */
public interface ProjectIdeaRepository extends JpaRepository<ProjectIdea, UUID> {

    List<ProjectIdea> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

    Optional<ProjectIdea> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
