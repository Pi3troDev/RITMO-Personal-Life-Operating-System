package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.devspace.dto.DevSkillRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Uma habilidade que o usuário marcou no catálogo ou criou. */
@Entity
@Table(name = "dev_skills")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DevSkill {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String catalogKey;

    private SkillArea area;

    private String name;

    private SkillStatus status;

    private Instant knownAt;

    @CreationTimestamp
    private Instant createdAt;

    public DevSkill(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário. A data de "já sei" é do servidor: fica enquanto continuar sabendo. */
    public void change(DevSkillRequest request, Instant now) {
        this.catalogKey = request.catalogKey();
        this.area = request.area();
        this.name = request.name().strip();
        this.status = request.status();
        if (status != SkillStatus.KNOWN) {
            this.knownAt = null;
        } else if (knownAt == null) {
            this.knownAt = now;
        }
    }
}
