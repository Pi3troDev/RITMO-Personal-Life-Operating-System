package br.com.pietroalves.dev.ritmo.devspace.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A página pública de alguém. Nasce desligada. */
@Entity
@Table(name = "dev_portfolios")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Portfolio {

    @Id
    private UUID userId;

    private String slug;
    private boolean enabled;
    private String displayName;
    private String headline;
    private String bio;
    private String githubUrl;
    private String linkedinUrl;
    private boolean showSkills;
    private String projectIds = "";

    public Portfolio(UUID userId) {
        this.userId = userId;
    }

    public List<UUID> selectedProjects() {
        return Arrays.stream(projectIds.split(",")).filter(id -> !id.isBlank()).map(UUID::fromString).toList();
    }

    public void select(List<UUID> ids) {
        this.projectIds = ids.stream().distinct().map(UUID::toString).collect(Collectors.joining(","));
    }
}
