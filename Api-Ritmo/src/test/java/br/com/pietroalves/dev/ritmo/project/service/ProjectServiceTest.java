package br.com.pietroalves.dev.ritmo.project.service;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.clockAt;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.LogoImageTest;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.project.dto.CreateProjectRequest;
import br.com.pietroalves.dev.ritmo.project.dto.ProjectResponse;
import br.com.pietroalves.dev.ritmo.project.dto.UpdateProjectRequest;
import br.com.pietroalves.dev.ritmo.project.model.Project;
import br.com.pietroalves.dev.ritmo.project.model.ProjectStatus;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectLogoRepository;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.repository.TaskRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    @Mock
    ProjectRepository projects;

    @Mock
    ProjectLogoRepository logos;

    @Mock
    TaskRepository tasks;

    @Mock
    AreaRepository areas;

    private ProjectService service;
    private final UUID userId = UUID.randomUUID();
    private final UUID projectId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        service = new ProjectService(projects, logos, tasks, areas, clockAt(NOW));
    }

    private Project project(String name) {
        Project project = new Project(userId);
        project.update(name, null, null, ProjectStatus.ACTIVE, null, null, null);
        ReflectionTestUtils.setField(project, "id", projectId);
        return project;
    }

    private TaskRepository.ProjectTaskCount count(StatusCategory status, long total) {
        return new TaskRepository.ProjectTaskCount() {
            @Override
            public UUID getProjectId() {
                return projectId;
            }

            @Override
            public StatusCategory getStatus() {
                return status;
            }

            @Override
            public long getTotal() {
                return total;
            }
        };
    }

    @Test
    void progressIsDoneTasksOverAllTasks() {
        Project project = project("RITMO");
        when(projects.findByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of(project));
        when(tasks.countByProject(userId)).thenReturn(List.of(
                count(StatusCategory.TODO, 1), count(StatusCategory.IN_PROGRESS, 1), count(StatusCategory.DONE, 1)));

        ProjectResponse response = service.list(userId).get(0);

        assertThat(response.openTaskCount()).isEqualTo(2);
        assertThat(response.doneTaskCount()).isEqualTo(1);
        assertThat(response.progress()).isEqualTo(33);
    }

    @Test
    void aProjectWithoutTasksHasZeroProgress() {
        when(projects.findByIdAndUserId(projectId, userId)).thenReturn(Optional.of(project("Novo")));

        assertThat(service.get(userId, projectId).progress()).isZero();
    }

    @Test
    void anEmptyListDoesNotQueryTaskCounts() {
        when(projects.findByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of());

        assertThat(service.list(userId)).isEmpty();
        verify(tasks, never()).countByProject(any());
    }

    @Test
    void createTrimsTextAndTurnsBlanksIntoNothing() {
        when(projects.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        ProjectResponse created = service.create(
                userId, new CreateProjectRequest("  RITMO  ", "   ", null, null, "", "https://github.com/a/b"));

        assertThat(created.name()).isEqualTo("RITMO");
        assertThat(created.description()).isNull();
        assertThat(created.siteUrl()).isNull();
        assertThat(created.repositoryUrl()).isEqualTo("https://github.com/a/b");
        assertThat(created.status()).isEqualTo(ProjectStatus.ACTIVE);
    }

    @Test
    void anAreaThatIsNotYoursIsRefused() {
        UUID area = UUID.randomUUID();
        when(areas.findByIdAndUserId(area, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(userId, new CreateProjectRequest("x", null, area, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(projects, never()).saveAndFlush(any());
    }

    @Test
    void someoneElsesProjectIsInvisibleForEveryOperation() {
        when(projects.findByIdAndUserId(projectId, userId)).thenReturn(Optional.empty());
        UpdateProjectRequest change =
                new UpdateProjectRequest("x", null, null, ProjectStatus.PAUSED, null, null, null);

        assertThatThrownBy(() -> service.get(userId, projectId)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.update(userId, projectId, change))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(userId, projectId)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.saveLogo(userId, projectId, LogoImageTest.PNG))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.logo(userId, projectId)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.deleteLogo(userId, projectId)).isInstanceOf(ResourceNotFoundException.class);
        verify(logos, never()).saveAndFlush(any());
    }

    @Test
    void aProjectWithoutALogoAnswersNotFound() {
        when(projects.findByIdAndUserId(projectId, userId)).thenReturn(Optional.of(project("x")));
        when(logos.findById(projectId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.logo(userId, projectId)).isInstanceOf(ResourceNotFoundException.class);
    }
}
