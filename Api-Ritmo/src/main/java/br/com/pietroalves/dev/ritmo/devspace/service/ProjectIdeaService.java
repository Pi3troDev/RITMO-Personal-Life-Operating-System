package br.com.pietroalves.dev.ritmo.devspace.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.devspace.dto.IdeaRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.IdeaResponse;
import br.com.pietroalves.dev.ritmo.devspace.model.ProjectIdea;
import br.com.pietroalves.dev.ritmo.devspace.repository.ProjectIdeaRepository;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As ideias de projetos, sempre filtradas pelo dono. */
@Service
public class ProjectIdeaService {

    static final int MAX_PER_USER = 200;

    private final ProjectIdeaRepository ideas;
    private final ProjectRepository projects;

    public ProjectIdeaService(ProjectIdeaRepository ideas, ProjectRepository projects) {
        this.ideas = ideas;
        this.projects = projects;
    }

    @Transactional(readOnly = true)
    public List<IdeaResponse> list(UUID userId) {
        return ideas.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream().map(IdeaResponse::from).toList();
    }

    @Transactional
    public IdeaResponse create(UUID userId, IdeaRequest request) {
        if (ideas.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " ideias. Exclua uma para criar outra.");
        }
        requireOwnedProject(userId, request.projectId());
        ProjectIdea idea = new ProjectIdea(userId);
        idea.change(request);
        return IdeaResponse.from(ideas.saveAndFlush(idea));
    }

    @Transactional
    public IdeaResponse update(UUID userId, UUID ideaId, IdeaRequest request) {
        ProjectIdea idea = require(userId, ideaId);
        requireOwnedProject(userId, request.projectId());
        idea.change(request);
        return IdeaResponse.from(idea);
    }

    @Transactional
    public void delete(UUID userId, UUID ideaId) {
        ideas.delete(require(userId, ideaId));
    }

    private void requireOwnedProject(UUID userId, UUID projectId) {
        if (projectId != null && !projects.existsByIdAndUserId(projectId, userId)) {
            throw new ResourceNotFoundException("Projeto não encontrado.");
        }
    }

    private ProjectIdea require(UUID userId, UUID ideaId) {
        return ideas.findByIdAndUserId(ideaId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Ideia não encontrada."));
    }
}
