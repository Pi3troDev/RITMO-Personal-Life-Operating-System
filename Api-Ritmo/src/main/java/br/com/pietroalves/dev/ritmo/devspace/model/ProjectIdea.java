package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.devspace.dto.IdeaRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Uma ideia de projeto, que pode depois virar um projeto de verdade. */
@Entity
@Table(name = "dev_ideas")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ProjectIdea {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String title;

    private String description;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> stack;

    private UUID projectId;

    @CreationTimestamp
    private Instant createdAt;

    public ProjectIdea(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro: o que não veio volta ao padrão. */
    public void change(IdeaRequest request) {
        this.title = request.title().strip();
        this.description = TextDefaults.orEmpty(request.description());
        this.stack = TextDefaults.stripped(request.stack());
        this.projectId = request.projectId();
    }
}
