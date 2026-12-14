package br.com.pietroalves.dev.ritmo.area.service;

import br.com.pietroalves.dev.ritmo.area.dto.AreaRequest;
import br.com.pietroalves.dev.ritmo.area.dto.AreaResponse;
import br.com.pietroalves.dev.ritmo.area.model.Area;
import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.user.repository.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras das áreas da vida. Toda operação recebe o id do dono e só enxerga as áreas dele. */
@Service
public class AreaService {

    private final AreaRepository areas;
    private final UserRepository users;

    public AreaService(AreaRepository areas, UserRepository users) {
        this.areas = areas;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<AreaResponse> list(UUID userId) {
        return areas.findByUserIdAndArchivedAtIsNullOrderByPositionAsc(userId).stream()
                .map(AreaResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AreaResponse get(UUID userId, UUID areaId) {
        return AreaResponse.from(require(userId, areaId));
    }

    @Transactional
    public AreaResponse create(UUID userId, AreaRequest request) {
        String name = request.name().strip();
        if (areas.existsByUserIdAndName(userId, name)) {
            throw new ConflictException("Você já tem uma área com este nome.");
        }
        int position = request.position() != null ? request.position() : areas.maxPosition(userId) + 1;
        Area area = new Area(users.getReferenceById(userId), name, request.color(), request.icon(), position);
        return AreaResponse.from(areas.save(area));
    }

    @Transactional
    public AreaResponse update(UUID userId, UUID areaId, AreaRequest request) {
        Area area = require(userId, areaId);
        String name = request.name().strip();
        if (!name.equals(area.getName()) && areas.existsByUserIdAndName(userId, name)) {
            throw new ConflictException("Você já tem uma área com este nome.");
        }
        area.setName(name);
        area.setColor(request.color());
        area.setIcon(request.icon());
        if (request.position() != null) {
            area.setPosition(request.position());
        }
        return AreaResponse.from(area);
    }

    /** As tarefas da área não são apagadas: o banco só remove o vínculo ({@code ON DELETE SET NULL}). */
    @Transactional
    public void delete(UUID userId, UUID areaId) {
        areas.delete(require(userId, areaId));
    }

    /** Busca filtrando pelo dono: área de outra pessoa é tratada como inexistente. */
    private Area require(UUID userId, UUID areaId) {
        return areas.findByIdAndUserId(areaId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Área não encontrada."));
    }
}
