package br.com.pietroalves.dev.ritmo.devspace.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.devspace.dto.DevSkillRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.DevSkillResponse;
import br.com.pietroalves.dev.ritmo.devspace.model.DevSkill;
import br.com.pietroalves.dev.ritmo.devspace.repository.DevSkillRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O mapa de habilidades, sempre filtrado pelo dono. */
@Service
public class DevSkillService {

    static final int MAX_PER_USER = 300;

    private final DevSkillRepository skills;
    private final Clock clock;

    public DevSkillService(DevSkillRepository skills, Clock clock) {
        this.skills = skills;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<DevSkillResponse> list(UUID userId) {
        return skills.findByUserIdOrderByCreatedAtAscIdAsc(userId).stream().map(DevSkillResponse::from).toList();
    }

    @Transactional
    public DevSkillResponse create(UUID userId, DevSkillRequest request) {
        if (skills.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " habilidades. Exclua uma para criar outra.");
        }
        if (request.catalogKey() != null && skills.existsByUserIdAndCatalogKey(userId, request.catalogKey())) {
            throw duplicated();
        }
        DevSkill skill = new DevSkill(userId);
        skill.change(request, clock.instant());
        return DevSkillResponse.from(skills.saveAndFlush(skill));
    }

    @Transactional
    public DevSkillResponse update(UUID userId, UUID skillId, DevSkillRequest request) {
        DevSkill skill = require(userId, skillId);
        if (request.catalogKey() != null
                && skills.existsByUserIdAndCatalogKeyAndIdNot(userId, request.catalogKey(), skillId)) {
            throw duplicated();
        }
        skill.change(request, clock.instant());
        return DevSkillResponse.from(skill);
    }

    @Transactional
    public void delete(UUID userId, UUID skillId) {
        skills.delete(require(userId, skillId));
    }

    private DevSkill require(UUID userId, UUID skillId) {
        return skills.findByIdAndUserId(skillId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Habilidade não encontrada."));
    }

    private static ConflictException duplicated() {
        return new ConflictException("Esse item do catálogo já está no seu mapa.");
    }
}
