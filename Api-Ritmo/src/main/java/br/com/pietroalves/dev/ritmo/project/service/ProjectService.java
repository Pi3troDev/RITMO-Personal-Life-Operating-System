package br.com.pietroalves.dev.ritmo.project.service;

import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.LogoImage;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.project.dto.CreateProjectRequest;
import br.com.pietroalves.dev.ritmo.project.dto.ProjectResponse;
import br.com.pietroalves.dev.ritmo.project.dto.UpdateProjectRequest;
import br.com.pietroalves.dev.ritmo.project.model.Project;
import br.com.pietroalves.dev.ritmo.project.model.ProjectLogo;
import br.com.pietroalves.dev.ritmo.project.model.ProjectStatus;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectLogoRepository;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.repository.TaskRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras dos projetos. Como nas outras funcionalidades, tudo é filtrado pelo id do dono: o projeto de
 * outra pessoa é tratado como inexistente.
 */
@Service
public class ProjectService {

    private final ProjectRepository projects;
    private final ProjectLogoRepository logos;
    private final TaskRepository tasks;
    private final AreaRepository areas;
    private final Clock clock;

    public ProjectService(
            ProjectRepository projects,
            ProjectLogoRepository logos,
            TaskRepository tasks,
            AreaRepository areas,
            Clock clock) {
        this.projects = projects;
        this.logos = logos;
        this.tasks = tasks;
        this.areas = areas;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> list(UUID userId) {
        return respond(userId, projects.findByUserIdOrderByCreatedAtDesc(userId));
    }

    @Transactional(readOnly = true)
    public ProjectResponse get(UUID userId, UUID projectId) {
        return respond(userId, require(userId, projectId));
    }

    @Transactional
    public ProjectResponse create(UUID userId, CreateProjectRequest request) {
        requireOwnedArea(userId, request.areaId());
        Project project = new Project(userId);
        project.update(
                request.name(),
                request.description(),
                request.areaId(),
                ProjectStatus.ACTIVE,
                request.dueDate(),
                request.siteUrl(),
                request.repositoryUrl());
        return ProjectResponse.from(projects.saveAndFlush(project), 0, 0, null);
    }

    @Transactional
    public ProjectResponse update(UUID userId, UUID projectId, UpdateProjectRequest request) {
        Project project = require(userId, projectId);
        requireOwnedArea(userId, request.areaId());
        project.update(
                request.name(),
                request.description(),
                request.areaId(),
                request.status(),
                request.dueDate(),
                request.siteUrl(),
                request.repositoryUrl());
        return respond(userId, project);
    }

    /** As tarefas não são apagadas: o banco só desfaz o vínculo. O logo vai junto. */
    @Transactional
    public void delete(UUID userId, UUID projectId) {
        projects.delete(require(userId, projectId));
    }

    @Transactional
    public ProjectResponse saveLogo(UUID userId, UUID projectId, byte[] file) {
        Project project = require(userId, projectId);
        LogoImage image = LogoImage.of(file);
        ProjectLogo logo = logos.findById(projectId).orElseGet(() -> new ProjectLogo(projectId));
        logo.replace(image, clock.instant());
        logos.saveAndFlush(logo);
        return respond(userId, project);
    }

    @Transactional(readOnly = true)
    public LogoImage logo(UUID userId, UUID projectId) {
        require(userId, projectId);
        return logos.findById(projectId)
                .map(l -> new LogoImage(l.getContentType(), l.getData()))
                .orElseThrow(() -> new ResourceNotFoundException("Este projeto não tem logo."));
    }

    @Transactional
    public void deleteLogo(UUID userId, UUID projectId) {
        require(userId, projectId);
        logos.findById(projectId).ifPresent(logos::delete);
    }

    private Project require(UUID userId, UUID projectId) {
        return projects.findByIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Projeto não encontrado."));
    }

    private void requireOwnedArea(UUID userId, UUID areaId) {
        if (areaId != null && areas.findByIdAndUserId(areaId, userId).isEmpty()) {
            throw new ResourceNotFoundException("Área não encontrada.");
        }
    }

    private ProjectResponse respond(UUID userId, Project project) {
        return respond(userId, List.of(project)).get(0);
    }

    /** Junta, com uma consulta cada (e não uma por projeto), as contagens de tarefas e as datas dos logos. */
    private List<ProjectResponse> respond(UUID userId, List<Project> found) {
        if (found.isEmpty()) {
            return List.of();
        }
        Map<UUID, Long> open = new HashMap<>();
        Map<UUID, Long> done = new HashMap<>();
        for (TaskRepository.ProjectTaskCount count : tasks.countByProject(userId)) {
            Map<UUID, Long> target = count.getStatus() == StatusCategory.DONE ? done : open;
            target.merge(count.getProjectId(), count.getTotal(), Long::sum);
        }
        Map<UUID, Instant> versions = new HashMap<>();
        logos.findVersions(found.stream().map(Project::getId).toList())
                .forEach(v -> versions.put(v.getProjectId(), v.getUpdatedAt()));
        return found.stream()
                .map(p -> ProjectResponse.from(
                        p, open.getOrDefault(p.getId(), 0L), done.getOrDefault(p.getId(), 0L), versions.get(p.getId())))
                .toList();
    }
}
