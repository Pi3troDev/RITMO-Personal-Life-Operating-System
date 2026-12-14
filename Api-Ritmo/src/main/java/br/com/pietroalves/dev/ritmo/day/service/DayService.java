package br.com.pietroalves.dev.ritmo.day.service;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.service.AgendaService;
import br.com.pietroalves.dev.ritmo.day.dto.DayItem;
import br.com.pietroalves.dev.ritmo.day.dto.DayOverview;
import br.com.pietroalves.dev.ritmo.day.model.DailyFocus;
import br.com.pietroalves.dev.ritmo.day.repository.DailyFocusRepository;
import br.com.pietroalves.dev.ritmo.goal.model.GoalStatus;
import br.com.pietroalves.dev.ritmo.goal.repository.GoalRepository;
import br.com.pietroalves.dev.ritmo.habit.service.HabitService;
import br.com.pietroalves.dev.ritmo.task.dto.TaskResponse;
import br.com.pietroalves.dev.ritmo.task.service.TaskService;
import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Monta o "Meu Dia": compromissos (inclusive do Google), tarefas do dia, atrasadas, foco e os totais. */
@Service
public class DayService {

    private final AgendaService agenda;
    private final TaskService tasks;
    private final DailyFocusRepository focus;
    private final UserSettingsRepository settings;
    private final UserZone zones;
    private final ReflectionService reflections;
    private final HabitService habits;
    private final GoalRepository goals;
    private final Clock clock;

    public DayService(
            AgendaService agenda,
            TaskService tasks,
            DailyFocusRepository focus,
            UserSettingsRepository settings,
            UserZone zones,
            ReflectionService reflections,
            HabitService habits,
            GoalRepository goals,
            Clock clock) {
        this.agenda = agenda;
        this.tasks = tasks;
        this.focus = focus;
        this.settings = settings;
        this.zones = zones;
        this.reflections = reflections;
        this.habits = habits;
        this.goals = goals;
        this.clock = clock;
    }

    /**
     * @param date o dia; nulo significa hoje no fuso do usuário
     */
    // Sem @Transactional: a agenda pode chamar o Google, e rede não deve segurar conexão do banco.
    public DayOverview overview(UUID userId, LocalDate date) {
        ZoneId zone = zones.of(userId);
        LocalDate today = LocalDate.now(clock.withZone(zone));
        LocalDate day = date == null ? today : date;
        Instant from = day.atStartOfDay(zone).toInstant();
        Instant to = day.plusDays(1).atStartOfDay(zone).toInstant();

        List<UUID> focusIds = focus.findByUserIdAndDayOrderByPosition(userId, day).stream()
                .map(DailyFocus::getTaskId)
                .toList();

        List<DayItem> items = new ArrayList<>();
        for (AgendaItem item : agenda.between(userId, day, day)) {
            if (item.kind() != AgendaKind.TASK) { // as tarefas vêm da consulta abaixo, que é mais ampla
                items.add(DayItem.ofAgenda(item));
            }
        }
        // Atrasadas só fazem sentido em "hoje": são o que ficou para trás até agora.
        for (TaskResponse task : tasks.forDay(userId, day, from, to, day.equals(today), focusIds)) {
            items.add(DayItem.ofTask(task, day, from, to, focusIds.contains(task.id())));
        }
        habits.forDay(userId, day).forEach(habit -> items.add(DayItem.ofHabit(habit)));
        items.sort(Comparator.comparing(DayItem::start, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(item -> !item.isFocus())
                .thenComparing(DayItem::title));

        return new DayOverview(
                day, focusIds, items, summarize(userId, items), reflections.find(userId, day).orElse(null));
    }

    /** Troca as prioridades do dia. Toda tarefa precisa ser do próprio usuário. */
    @Transactional
    public void setFocus(UUID userId, LocalDate day, List<UUID> taskIds) {
        List<UUID> unique = taskIds.stream().distinct().toList();
        unique.forEach(id -> tasks.get(userId, id)); // 404 se não for dele
        focus.clear(userId, day);
        for (int i = 0; i < unique.size(); i++) {
            focus.save(new DailyFocus(userId, day, unique.get(i), (short) i));
        }
    }

    private DayOverview.Summary summarize(UUID userId, List<DayItem> items) {
        int events = 0;
        int pending = 0;
        int done = 0;
        int planned = 0;
        int habitsScheduled = 0;
        int habitsDone = 0;
        for (DayItem item : items) {
            if (DayItem.SKIPPED.equals(item.status())) {
                continue;
            }
            if (DayItem.HABIT.equals(item.kind())) {
                habitsScheduled++;
                habitsDone += DayItem.DONE.equals(item.status()) ? 1 : 0;
            } else if (DayItem.EVENT.equals(item.kind())) {
                events++;
            } else if (DayItem.DONE.equals(item.status())) {
                done++;
            } else {
                pending++;
            }
            planned += item.durationMinutes() == null ? 0 : item.durationMinutes();
        }
        int capacity = settings.findById(userId).map(UserSettings::getDailyCapacityMinutes).orElse(0);
        // O anel do dia conta o que dá para concluir: tarefas e hábitos.
        int total = done + pending + habitsScheduled;
        double rate = total == 0 ? 0 : (double) (done + habitsDone) / total;
        int activeGoals = Math.toIntExact(goals.countByUserIdAndStatus(userId, GoalStatus.ACTIVE));
        return new DayOverview.Summary(
                events, pending, done, habitsScheduled, habitsDone, activeGoals, planned, 0, capacity, rate);
    }
}
