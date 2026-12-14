package br.com.pietroalves.dev.ritmo.task.service;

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
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.Task;
import br.com.pietroalves.dev.ritmo.task.repository.BoardColumnRepository;
import br.com.pietroalves.dev.ritmo.task.repository.BoardRepository;
import br.com.pietroalves.dev.ritmo.task.repository.TaskRepository;
import br.com.pietroalves.dev.ritmo.task.repository.TaskSpecifications;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras das tarefas. Segurança: todo acesso (tarefa, coluna ou área) é filtrado pelo id do dono,
 * então um usuário nunca toca nos dados de outro, nem sabendo os ids.
 */
@Service
public class TaskService {

    /** Espaço entre tarefas ao adicionar no fim; deixa folga para inserir entre duas sem renumerar. */
    private static final double POSITION_STEP = 1000.0;

    private static final Sort DEFAULT_SORT = Sort.by("position").ascending().and(Sort.by("createdAt").ascending());

    private final TaskRepository tasks;
    private final BoardRepository boards;
    private final BoardColumnRepository columns;
    private final AreaRepository areas;
    private final ProjectRepository projects;
    private final GoalRepository goals;
    private final CompletionService completions;
    private final Clock clock;

    public TaskService(
            TaskRepository tasks,
            BoardRepository boards,
            BoardColumnRepository columns,
            AreaRepository areas,
            ProjectRepository projects,
            GoalRepository goals,
            CompletionService completions,
            Clock clock) {
        this.tasks = tasks;
        this.boards = boards;
        this.columns = columns;
        this.areas = areas;
        this.projects = projects;
        this.goals = goals;
        this.completions = completions;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> list(
            UUID userId, StatusCategory status, UUID areaId, UUID projectId, int page, int size) {
        Specification<Task> spec = TaskSpecifications.ownedBy(userId);
        if (status != null) {
            spec = spec.and(TaskSpecifications.hasStatus(status));
        }
        if (areaId != null) {
            spec = spec.and(TaskSpecifications.inArea(areaId));
        }
        if (projectId != null) {
            spec = spec.and(TaskSpecifications.inProject(projectId));
        }
        return PageResponse.of(tasks.findAll(spec, PageRequest.of(page, size, DEFAULT_SORT)), TaskResponse::from);
    }

    @Transactional(readOnly = true)
    public TaskResponse get(UUID userId, UUID taskId) {
        return TaskResponse.from(require(userId, taskId));
    }

    /** Tarefas do usuário com horário marcado dentro do período (entram na agenda). */
    @Transactional(readOnly = true)
    public List<TaskResponse> scheduledBetween(UUID userId, Instant from, Instant to) {
        return tasks.findScheduledBetween(userId, from, to).stream().map(TaskResponse::from).toList();
    }

    /** Tarefas que aparecem no Meu Dia de {@code day}. */
    @Transactional(readOnly = true)
    public List<TaskResponse> forDay(
            UUID userId, LocalDate day, Instant from, Instant to, boolean withOverdue, List<UUID> focus) {
        return tasks.findForDay(userId, day, from, to, withOverdue, StatusCategory.DONE, focus).stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional
    public TaskResponse create(UUID userId, CreateTaskRequest request) {
        requireOwnedArea(userId, request.areaId());
        requireOwnedProject(userId, request.projectId());
        requireOwnedGoal(userId, request.goalId());
        BoardColumn column = request.columnId() != null
                ? requireColumn(userId, request.columnId())
                : defaultTodoColumn(userId);
        Task task = new Task(userId, request.title().strip(), column, nextPosition(column.getId()), clock.instant());
        task.update(
                request.title().strip(),
                request.description(),
                request.priority(),
                request.areaId(),
                request.dueDate(),
                request.scheduledStart(),
                request.estimateMinutes(),
                cleanTags(request.tags()),
                request.notes());
        task.assignTo(request.projectId());
        task.linkToGoal(request.goalId());
        // saveAndFlush: os timestamps (createdAt/updatedAt) só são preenchidos pelo Hibernate no flush;
        // sem ele a resposta de criação sairia com esses campos nulos.
        Task saved = tasks.saveAndFlush(task);
        completions.sync(saved);
        return TaskResponse.from(saved);
    }

    @Transactional
    public TaskResponse update(UUID userId, UUID taskId, UpdateTaskRequest request) {
        Task task = require(userId, taskId);
        requireOwnedArea(userId, request.areaId());
        requireOwnedProject(userId, request.projectId());
        requireOwnedGoal(userId, request.goalId());
        task.update(
                request.title().strip(),
                request.description(),
                request.priority(),
                request.areaId(),
                request.dueDate(),
                request.scheduledStart(),
                request.estimateMinutes(),
                cleanTags(request.tags()),
                request.notes());
        task.assignTo(request.projectId());
        task.linkToGoal(request.goalId());
        completions.sync(task); // a área ou a estimativa de uma concluída podem ter mudado
        return TaskResponse.from(task);
    }

    @Transactional
    public TaskResponse move(UUID userId, UUID taskId, MoveTaskRequest request) {
        Task task = require(userId, taskId);
        BoardColumn column = requireColumn(userId, request.columnId());
        double position = request.position() != null ? request.position() : nextPosition(column.getId());
        task.moveTo(column, position, clock.instant());
        completions.sync(task);
        return TaskResponse.from(task);
    }

    @Transactional
    public void delete(UUID userId, UUID taskId) {
        tasks.delete(require(userId, taskId));
    }

    private Task require(UUID userId, UUID taskId) {
        return tasks.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tarefa não encontrada."));
    }

    private BoardColumn requireColumn(UUID userId, UUID columnId) {
        return columns.findByIdAndUserId(columnId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Coluna não encontrada."));
    }

    /** Uma área informada precisa existir e ser do usuário. */
    private void requireOwnedArea(UUID userId, UUID areaId) {
        if (areaId != null && areas.findByIdAndUserId(areaId, userId).isEmpty()) {
            throw new ResourceNotFoundException("Área não encontrada.");
        }
    }

    /** Um projeto informado precisa existir e ser do usuário. */
    private void requireOwnedProject(UUID userId, UUID projectId) {
        if (projectId != null && !projects.existsByIdAndUserId(projectId, userId)) {
            throw new ResourceNotFoundException("Projeto não encontrado.");
        }
    }

    /** Um objetivo informado precisa existir e ser do usuário. */
    private void requireOwnedGoal(UUID userId, UUID goalId) {
        if (goalId != null && !goals.existsByIdAndUserId(goalId, userId)) {
            throw new ResourceNotFoundException("Objetivo não encontrado.");
        }
    }

    private BoardColumn defaultTodoColumn(UUID userId) {
        Board board = boards.findByUserIdAndDefaultBoardTrue(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Quadro não encontrado."));
        return columns.findFirstByBoardIdAndUserIdAndStatusCategoryOrderByPositionAsc(
                        board.getId(), userId, StatusCategory.TODO)
                .orElseThrow(() -> new ResourceNotFoundException("Coluna não encontrada."));
    }

    private double nextPosition(UUID columnId) {
        Double max = tasks.maxPosition(columnId);
        return max == null ? POSITION_STEP : max + POSITION_STEP;
    }

    /** Tira espaços, descarta vazias e repetidas, preservando a ordem. */
    private static List<String> cleanTags(List<String> tags) {
        if (tags == null) {
            return List.of();
        }
        return tags.stream().map(String::strip).filter(t -> !t.isEmpty()).distinct().toList();
    }
}
