package br.com.pietroalves.dev.ritmo.project.model;

import br.com.pietroalves.dev.ritmo.common.LogoImage;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O logo de um projeto (no máximo um), guardado no próprio banco. */
@Entity
@Table(name = "project_logos")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ProjectLogo {

    @Id
    private UUID projectId;

    private String contentType;

    private byte[] data;

    private Instant updatedAt;

    public ProjectLogo(UUID projectId) {
        this.projectId = projectId;
    }

    public void replace(LogoImage image, Instant now) {
        this.contentType = image.contentType();
        this.data = image.data();
        this.updatedAt = now;
    }
}
