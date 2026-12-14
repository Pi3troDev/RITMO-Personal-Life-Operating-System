package br.com.pietroalves.dev.ritmo.project.repository;

import br.com.pietroalves.dev.ritmo.project.model.ProjectLogo;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code project_logos}. Só é usada depois de conferir o dono do projeto. */
public interface ProjectLogoRepository extends JpaRepository<ProjectLogo, UUID> {

    /** Só a data de cada logo, sem carregar os bytes (para a lista de projetos). */
    @Query("select l.projectId as projectId, l.updatedAt as updatedAt from ProjectLogo l where l.projectId in :ids")
    List<LogoVersion> findVersions(@Param("ids") Collection<UUID> projectIds);

    /** Projeto e quando o logo dele mudou pela última vez. */
    interface LogoVersion {
        UUID getProjectId();

        Instant getUpdatedAt();
    }
}
