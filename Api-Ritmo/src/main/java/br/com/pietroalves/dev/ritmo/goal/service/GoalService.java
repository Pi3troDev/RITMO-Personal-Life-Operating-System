package br.com.pietroalves.dev.ritmo.goal.service;

import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.goal.dto.CreateMilestoneRequest;
import br.com.pietroalves.dev.ritmo.goal.dto.GoalRequest;
import br.com.pietroalves.dev.ritmo.goal.dto.GoalResponse;
import br.com.pietroalves.dev.ritmo.goal.dto.ProgressRequest;
import br.com.pietroalves.dev.ritmo.goal.dto.UpdateMilestoneRequest;
import br.com.pietroalves.dev.ritmo.goal.model.Goal;
import br.com.pietroalves.dev.ritmo.goal.model.GoalMilestone;
import br.com.pietroalves.dev.ritmo.goal.repository.GoalMilestoneRepository;
import br.com.pietroalves.dev.ritmo.goal.repository.GoalRepository;
import br.com.pietroalves.dev.ritmo.habit.model.CheckinStatus;
import br.com.pietroalves.dev.ritmo.habit.model.Habit;
import br.com.pietroalves.dev.ritmo.habit.model.HabitCheckin;
import br.com.pietroalves.dev.ritmo.habit.repository.HabitCheckinRepository;
import br.com.pietroalves.dev.ritmo.habit.repository.HabitRepository;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.Task;
import br.com.pietroalves.dev.ritmo.task.repository.TaskRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Objetivos, seus marcos e os vínculos com hábitos e tarefas. Tudo é filtrado pelo id do dono: o que
 * é de outra pessoa é tratado como inexistente.
 */
@Service
public class GoalService {

    static final int MAX_PER_USER = 50;
    static final int MAX_MILESTONES = 50;

    private final GoalRepository goals;
    private final GoalMilestoneRepository milestones;
    private final HabitRepository habits;
    private final HabitCheckinRepository checkins;
    private final TaskRepository tasks;
    private final AreaRepository areas;
    private final UserZone zones;
    private final Clock clock;

    public GoalService(
            GoalRepository goals,
            GoalMilestoneRepository milestones,
            HabitRepository habits,
            HabitCheckinRepository checkins,
            TaskRepository tasks,
            AreaRepository areas,
            UserZone zones,
            Clock clock) {
        this.goals = goals;
        this.milestones = milestones;
        this.habits = habits;
        this.checkins = checkins;
        this.tasks = tasks;
        this.areas = areas;
        this.zones = zones;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<GoalResponse> list(UUID userId) {
        return respond(userId, goals.findByUserIdOrderByCreatedAt(userId));
    }

    /** O progresso de cada objetivo do usuário: o mesmo número que a lista de objetivos mostra. */
    @Transactional(readOnly = true)
    public Map<UUID, Integer> progressByGoal(UUID userId) {
        List<Goal> own = goals.findByUserIdOrderByCreatedAt(userId);
        Map<UUID, List<GoalMilestone>> steps = stepsOf(own);
        return own.stream()
                .collect(Collectors.toMap(
                        Goal::getId, goal -> progressOf(goal, steps.getOrDefault(goal.getId(), List.of()))));
    }

    @Transactional
    public GoalResponse create(UUID userId, GoalRequest request) {
        if (goals.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " objetivos. Exclua um para criar outro.");
        }
        requireOwnedArea(userId, request.areaId());
        Goal goal = new Goal(userId);
        goal.change(request);
        Goal saved = goals.saveAndFlush(goal);
        List<GoalRequest.NewMilestone> initial = request.milestones() == null ? List.of() : request.milestones();
        for (int i = 0; i < initial.size(); i++) {
            milestones.save(new GoalMilestone(saved.getId(), initial.get(i).title(), null, i));
        }
        if (request.habitIds() != null) {
            linkHabits(userId, saved.getId(), request.habitIds());
        }
        return respond(userId, saved);
    }

    @Transactional
    public GoalResponse update(UUID userId, UUID goalId, GoalRequest request) {
        Goal goal = require(userId, goalId);
        requireOwnedArea(userId, request.areaId());
        goal.change(request);
        if (request.habitIds() != null) {
            linkHabits(userId, goalId, request.habitIds());
        }
        return respond(userId, goal);
    }

    /** Marcos vão junto; hábitos e tarefas ficam, só sem o vínculo. */
    @Transactional
    public void delete(UUID userId, UUID goalId) {
        goals.delete(require(userId, goalId));
    }

    @Transactional
    public GoalResponse advance(UUID userId, UUID goalId, ProgressRequest request) {
        Goal goal = require(userId, goalId);
        goal.advance(request.value());
        return respond(userId, goal);
    }

    @Transactional
    public GoalResponse addMilestone(UUID userId, UUID goalId, CreateMilestoneRequest request) {
        Goal goal = require(userId, goalId);
        List<GoalMilestone> current = milestones.findByGoalIdInOrderByPosition(List.of(goalId));
        if (current.size() >= MAX_MILESTONES) {
            throw new ConflictException("Limite de " + MAX_MILESTONES + " marcos por objetivo.");
        }
        int position = current.isEmpty() ? 0 : current.getLast().getPosition() + 1;
        milestones.saveAndFlush(new GoalMilestone(goalId, request.title(), request.dueDate(), position));
        return respond(userId, goal);
    }

    @Transactional
    public GoalResponse updateMilestone(
            UUID userId, UUID goalId, UUID milestoneId, UpdateMilestoneRequest request) {
        Goal goal = require(userId, goalId);
        requireMilestone(goalId, milestoneId)
                .change(request.title(), request.dueDate(), request.done(), clock.instant());
        return respond(userId, goal);
    }

    @Transactional
    public void deleteMilestone(UUID userId, UUID goalId, UUID milestoneId) {
        require(userId, goalId);
        milestones.delete(requireMilestone(goalId, milestoneId));
    }

    /** Liga exatamente os hábitos pedidos; os que saíram da lista ficam soltos. */
    private void linkHabits(UUID userId, UUID goalId, List<UUID> wanted) {
        List<Habit> own = habits.findByUserIdOrderByCreatedAt(userId);
        if (!own.stream().map(Habit::getId).toList().containsAll(wanted)) {
            throw new ResourceNotFoundException("Hábito não encontrado.");
        }
        for (Habit habit : own) {
            if (wanted.contains(habit.getId())) {
                habit.linkTo(goalId);
            } else if (goalId.equals(habit.getGoalId())) {
                habit.linkTo(null);
            }
        }
    }

    private GoalResponse respond(UUID userId, Goal goal) {
        return respond(userId, List.of(goal)).getFirst();
    }

    private List<GoalResponse> respond(UUID userId, List<Goal> list) {
        List<UUID> ids = list.stream().map(Goal::getId).toList();
        Map<UUID, List<GoalMilestone>> steps = stepsOf(list);
        Map<UUID, List<UUID>> linked = habits.findByUserIdOrderByCreatedAt(userId).stream()
                .filter(habit -> habit.getGoalId() != null)
                .collect(Collectors.groupingBy(
                        Habit::getGoalId, Collectors.mapping(Habit::getId, Collectors.toList())));
        Map<UUID, List<Task>> work = tasks.findByUserIdAndGoalIdIn(userId, ids).stream()
                .collect(Collectors.groupingBy(Task::getGoalId));
        Map<UUID, LocalDate> practised = checkins
                .findByHabitIdIn(linked.values().stream().flatMap(List::stream).toList()).stream()
                .filter(checkin -> checkin.getStatus() != CheckinStatus.SKIPPED)
                .collect(Collectors.toMap(
                        HabitCheckin::getHabitId, HabitCheckin::getDay, (a, b) -> a.isAfter(b) ? a : b));
        return list.stream()
                .map(goal -> view(
                        userId,
                        goal,
                        steps.getOrDefault(goal.getId(), List.of()),
                        linked.getOrDefault(goal.getId(), List.of()),
                        work.getOrDefault(goal.getId(), List.of()),
                        practised))
                .toList();
    }

    private Map<UUID, List<GoalMilestone>> stepsOf(List<Goal> list) {
        return milestones.findByGoalIdInOrderByPosition(list.stream().map(Goal::getId).toList()).stream()
                .collect(Collectors.groupingBy(GoalMilestone::getGoalId));
    }

    private static int progressOf(Goal goal, List<GoalMilestone> steps) {
        return goal.progress(steps.stream().filter(m -> m.getDoneAt() != null).count(), steps.size());
    }

    private GoalResponse view(
            UUID userId,
            Goal goal,
            List<GoalMilestone> steps,
            List<UUID> habitIds,
            List<Task> linkedTasks,
            Map<UUID, LocalDate> practised) {
        long finished = linkedTasks.stream().filter(t -> t.getStatus() == StatusCategory.DONE).count();
        GoalResponse.Metric metric = goal.getMetricKind() == null
                ? null
                : new GoalResponse.Metric(
                        goal.getMetricKind(), goal.getMetricCurrent(), goal.getMetricTarget(), goal.getMetricUnit());
        return new GoalResponse(
                goal.getId(),
                goal.getName(),
                goal.getDescription(),
                goal.getCategory(),
                goal.getColor(),
                goal.getIcon(),
                goal.getAreaId(),
                goal.getStatus(),
                LocalDate.ofInstant(goal.getCreatedAt(), zones.of(userId)),
                goal.getTargetDate(),
                goal.getProgressMode(),
                progressOf(goal, steps),
                metric,
                null,
                steps.stream().map(GoalResponse.Milestone::from).toList(),
                habitIds,
                linkedTasks.size() - finished,
                finished,
                lastActivity(goal, steps, habitIds, linkedTasks, practised),
                List.of(),
                goal.getCreatedAt());
    }

    /** A última vez que algo ligado ao objetivo se mexeu. */
    private static Instant lastActivity(
            Goal goal,
            List<GoalMilestone> steps,
            List<UUID> habitIds,
            List<Task> linkedTasks,
            Map<UUID, LocalDate> practised) {
        return Stream.of(
                        Stream.of(goal.getUpdatedAt()),
                        steps.stream().map(GoalMilestone::getDoneAt),
                        linkedTasks.stream().map(Task::getUpdatedAt),
                        habitIds.stream()
                                .map(practised::get)
                                .filter(Objects::nonNull)
                                .map(day -> day.atStartOfDay(ZoneOffset.UTC).toInstant()))
                .flatMap(s -> s)
                .filter(Objects::nonNull)
                .max(Comparator.naturalOrder())
                .orElse(goal.getCreatedAt());
    }

    private Goal require(UUID userId, UUID goalId) {
        return goals.findByIdAndUserId(goalId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Objetivo não encontrado."));
    }

    private GoalMilestone requireMilestone(UUID goalId, UUID milestoneId) {
        return milestones.findByIdAndGoalId(milestoneId, goalId)
                .orElseThrow(() -> new ResourceNotFoundException("Marco não encontrado."));
    }

    private void requireOwnedArea(UUID userId, UUID areaId) {
        if (areaId != null && areas.findByIdAndUserId(areaId, userId).isEmpty()) {
            throw new ResourceNotFoundException("Área não encontrada.");
        }
    }
}
