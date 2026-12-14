package br.com.pietroalves.dev.ritmo.project.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** Um projeto do usuário. As tarefas apontam para ele; o progresso é calculado a partir delas. */
@Entity
@Table(name = "projects")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID areaId;

    private String name;

    private String description;

    private ProjectStatus status = ProjectStatus.ACTIVE;

    private LocalDate dueDate;

    private String siteUrl;

    private String repositoryUrl;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public Project(UUID userId) {
        this.userId = userId;
    }

    /** Substitui os campos editáveis. Textos em branco viram "não informado". */
    public void update(
            String name,
            String description,
            UUID areaId,
            ProjectStatus status,
            LocalDate dueDate,
            String siteUrl,
            String repositoryUrl) {
        this.name = name.strip();
        this.description = blankToNull(description);
        this.areaId = areaId;
        this.status = status;
        this.dueDate = dueDate;
        this.siteUrl = blankToNull(siteUrl);
        this.repositoryUrl = blankToNull(repositoryUrl);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
