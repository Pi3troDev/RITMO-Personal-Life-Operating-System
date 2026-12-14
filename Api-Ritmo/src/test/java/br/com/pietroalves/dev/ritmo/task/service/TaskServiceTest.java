package br.com.pietroalves.dev.ritmo.task.service;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.clockAt;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.PageResponse;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.goal.repository.GoalRepository;
import br.com.pietroalves.dev.ritmo.project.repository.ProjectRepository;
import br.com.pietroalves.dev.ritmo.task.dto.CreateTaskRequest;
import br.com.pietroalves.dev.ritmo.task.dto.MoveTaskRequest;
import br.com.pietroalves.dev.ritmo.task.dto.TaskResponse;
import br.com.pietroalves.dev.ritmo.task.dto.UpdateTaskRequest;
import br.com.pietroalves.dev.ritmo.task.model.Board;
import br.com.pietroalves.dev.ritmo.task.model.BoardColumn;
import br.com.pietroalves.dev.ritmo.task.model.Priority;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.Task;
import br.com.pietroalves.dev.ritmo.task.repository.BoardColumnRepository;
import br.com.pietroalves.dev.ritmo.task.repository.BoardRepository;
import br.com.pietroalves.dev.ritmo.task.repository.TaskRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    TaskRepository tasks;

    @Mock
    BoardRepository boards;

    @Mock
    BoardColumnRepository columns;

    @Mock
    AreaRepository areas;

    @Mock
    ProjectRepository projects;

    @Mock
    GoalRepository goals;

    @Mock
    CompletionService completions;

    private TaskService service;
    private final UUID userId = UUID.randomUUID();
    private final UUID boardId = UUID.randomUUID();
    private BoardColumn todo;
    private BoardColumn done;

    @BeforeEach
    void setUp() {
        service = new TaskService(tasks, boards, columns, areas, projects, goals, completions, clockAt(NOW));
        todo = column("A fazer", StatusCategory.TODO);
        done = column("Concluído", StatusCategory.DONE);
    }

    private BoardColumn column(String name, StatusCategory category) {
        BoardColumn c = new BoardColumn(userId, boardId, name, category, 1000);
        ReflectionTestUtils.setField(c, "id", UUID.randomUUID());
        return c;
    }

    private CreateTaskRequest create(String title, UUID columnId, UUID areaId) {
        return new CreateTaskRequest(title, null, columnId, areaId, null, null, null, null, null, null, null, null);
    }

    @Test
    void createWithoutColumnUsesTheTodoColumnOfTheDefaultBoard() {
        Board board = new Board(userId, "Meu quadro", true);
        ReflectionTestUtils.setField(board, "id", boardId);
        when(boards.findByUserIdAndDefaultBoardTrue(userId)).thenReturn(Optional.of(board));
        when(columns.findFirstByBoardIdAndUserIdAndStatusCategoryOrderByPositionAsc(
                        boardId, userId, StatusCategory.TODO))
                .thenReturn(Optional.of(todo));
        when(tasks.maxPosition(todo.getId())).thenReturn(null);
        when(tasks.saveAndFlush(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskResponse created = service.create(userId, create("  Estudar ", null, null));

        assertThat(created.title()).isEqualTo("Estudar");
        assertThat(created.status()).isEqualTo(StatusCategory.TODO);
        assertThat(created.position()).isEqualTo(1000.0);
        assertThat(created.priority()).isEqualTo(Priority.NONE);
    }

    @Test
    void createAppendsAfterTheLastTaskOfTheColumn() {
        when(columns.findByIdAndUserId(todo.getId(), userId)).thenReturn(Optional.of(todo));
        when(tasks.maxPosition(todo.getId())).thenReturn(3000.0);
        when(tasks.saveAndFlush(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.create(userId, create("X", todo.getId(), null)).position()).isEqualTo(4000.0);
    }

    @Test
    void createRejectsAnAreaThatIsNotTheUsers() {
        UUID foreignArea = UUID.randomUUID();
        when(areas.findByIdAndUserId(foreignArea, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(userId, create("X", null, foreignArea)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(tasks, never()).save(any());
    }

    @Test
    void createRejectsAColumnThatIsNotTheUsers() {
        UUID foreignColumn = UUID.randomUUID();
        when(columns.findByIdAndUserId(foreignColumn, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(userId, create("X", foreignColumn, null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void createFailsClearlyWhenTheUserHasNoDefaultBoard() {
        when(boards.findByUserIdAndDefaultBoardTrue(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(userId, create("X", null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void moveChangesStatusAndCompletion() {
        UUID taskId = UUID.randomUUID();
        Task task = new Task(userId, "T", todo, 1000, NOW);
        when(tasks.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(task));
        when(columns.findByIdAndUserId(done.getId(), userId)).thenReturn(Optional.of(done));
        when(tasks.maxPosition(done.getId())).thenReturn(null);

        TaskResponse moved = service.move(userId, taskId, new MoveTaskRequest(done.getId(), null));

        assertThat(moved.status()).isEqualTo(StatusCategory.DONE);
        assertThat(moved.completedAt()).isEqualTo(NOW);
        assertThat(moved.position()).isEqualTo(1000.0);
    }

    @Test
    void moveUsesTheGivenPosition() {
        UUID taskId = UUID.randomUUID();
        Task task = new Task(userId, "T", todo, 1000, NOW);
        when(tasks.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(task));
        when(columns.findByIdAndUserId(done.getId(), userId)).thenReturn(Optional.of(done));

        assertThat(service.move(userId, taskId, new MoveTaskRequest(done.getId(), 42.5)).position())
                .isEqualTo(42.5);
    }

    @Test
    void updateChangesEditableFieldsAndCleansTags() {
        UUID taskId = UUID.randomUUID();
        Task task = new Task(userId, "T", todo, 1000, NOW);
        when(tasks.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(task));

        TaskResponse updated = service.update(
                userId,
                taskId,
                new UpdateTaskRequest(
                        " Novo ", "desc", null, null, null, Priority.HIGH, null, null, 30,
                        List.of(" a ", "a", "b"), "nota"));

        assertThat(updated.title()).isEqualTo("Novo");
        assertThat(updated.priority()).isEqualTo(Priority.HIGH);
        assertThat(updated.tags()).containsExactly("a", "b");
        assertThat(updated.estimateMinutes()).isEqualTo(30);
    }

    private UpdateTaskRequest updateWithProject(UUID projectId) {
        return new UpdateTaskRequest(
                "T", null, null, projectId, null, null, null, null, null, null, null);
    }

    @Test
    void aTaskCanBeLinkedToAndUnlinkedFromAnOwnedProject() {
        UUID taskId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        Task task = new Task(userId, "T", todo, 1000, NOW);
        when(tasks.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(task));
        when(projects.existsByIdAndUserId(projectId, userId)).thenReturn(true);

        assertThat(service.update(userId, taskId, updateWithProject(projectId)).projectId()).isEqualTo(projectId);
        assertThat(service.update(userId, taskId, updateWithProject(null)).projectId()).isNull();
    }

    @Test
    void linkingToSomeoneElsesProjectIsRefused() {
        UUID taskId = UUID.randomUUID();
        UUID foreignProject = UUID.randomUUID();
        Task task = new Task(userId, "T", todo, 1000, NOW);
        when(tasks.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(task));
        when(projects.existsByIdAndUserId(foreignProject, userId)).thenReturn(false);

        assertThatThrownBy(() -> service.update(userId, taskId, updateWithProject(foreignProject)))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThat(task.getProjectId()).isNull();
    }

    @Test
    void getAndDeleteOfAForeignTaskAreNotFound() {
        UUID taskId = UUID.randomUUID();
        when(tasks.findByIdAndUserId(taskId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(userId, taskId)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(userId, taskId)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteRemovesAnOwnedTask() {
        UUID taskId = UUID.randomUUID();
        Task task = new Task(userId, "T", todo, 1000, NOW);
        when(tasks.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(task));

        service.delete(userId, taskId);

        verify(tasks).delete(task);
    }

    @Test
    @SuppressWarnings("unchecked")
    void listScopesToTheOwnerAndMapsThePage() {
        Task task = new Task(userId, "T", todo, 1000, NOW);
        when(tasks.findAll(any(Specification.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(task)));

        UUID area = UUID.randomUUID();
        UUID project = UUID.randomUUID();
        PageResponse<TaskResponse> page = service.list(userId, StatusCategory.TODO, area, project, 0, 50);

        assertThat(page.items()).hasSize(1);
        assertThat(page.totalItems()).isEqualTo(1);
    }
}
