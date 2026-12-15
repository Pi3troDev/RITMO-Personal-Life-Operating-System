package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.devspace.model.DevSkill;
import br.com.pietroalves.dev.ritmo.devspace.model.SkillArea;
import br.com.pietroalves.dev.ritmo.devspace.model.SkillStatus;
import java.time.Instant;
import java.util.UUID;

/** Uma habilidade do mapa. */
public record DevSkillResponse(
        UUID id,
        String catalogKey,
        SkillArea area,
        String name,
        SkillStatus status,
        Instant knownAt,
        Instant createdAt) {

    public static DevSkillResponse from(DevSkill skill) {
        return new DevSkillResponse(
                skill.getId(),
                skill.getCatalogKey(),
                skill.getArea(),
                skill.getName(),
                skill.getStatus(),
                skill.getKnownAt(),
                skill.getCreatedAt());
    }
}
