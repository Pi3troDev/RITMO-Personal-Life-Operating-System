package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.devspace.dto.BugRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/** Uma anotação do diário de bugs: o problema, a causa e como foi resolvido. */
@Entity
@Table(name = "dev_bugs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BugEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String title;

    private String problem;

    private String cause;

    private String solution;

    private String code;

    private String language;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> tags;

    private UUID projectId;

    private LocalDate solvedOn;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public BugEntry(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro. Os textos longos ficam como vieram, com a indentação do código. */
    public void change(BugRequest request) {
        this.title = request.title().strip();
        this.problem = request.problem();
        this.cause = TextDefaults.orEmpty(request.cause());
        this.solution = TextDefaults.orEmpty(request.solution());
        this.code = TextDefaults.orEmpty(request.code());
        this.language = TextDefaults.orEmpty(request.language()).strip();
        this.tags = TextDefaults.stripped(request.tags());
        this.projectId = request.projectId();
        this.solvedOn = request.solvedOn();
    }
}
