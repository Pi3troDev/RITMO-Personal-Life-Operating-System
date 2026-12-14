package br.com.pietroalves.dev.ritmo.day.dto;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import br.com.pietroalves.dev.ritmo.habit.dto.DayHabit;
import br.com.pietroalves.dev.ritmo.habit.model.CheckinStatus;
import br.com.pietroalves.dev.ritmo.task.dto.TaskResponse;
import br.com.pietroalves.dev.ritmo.task.model.Priority;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Uma linha do dia: um compromisso, uma tarefa ou um hábito.
 *
 * @param id              {@code tipo:refId}, único dentro do dia
 * @param kind            {@code event} ou {@code task}
 * @param refId           id do compromisso (ou do evento no Google) ou da tarefa
 * @param start           nulo quando não tem horário
 * @param status          {@code pending}, {@code done} ou {@code skipped} (compromisso cancelado)
 * @param overdue         tarefa com prazo anterior ao dia e ainda aberta
 */
public record DayItem(
        String id,
        String kind,
        String refId,
        String title,
        UUID areaId,
        UUID goalId,
        Instant start,
        Integer durationMinutes,
        String status,
        Priority priority,
        boolean isFocus,
        boolean overdue) {

    public static final String EVENT = "event";
    static final String TASK = "task";
    public static final String HABIT = "habit";
    static final String PENDING = "pending";
    public static final String DONE = "done";
    public static final String SKIPPED = "skipped";

    public static DayItem ofAgenda(AgendaItem item) {
        String status = item.status() == EventStatus.CANCELLED
                ? SKIPPED
                : item.status() == EventStatus.DONE ? DONE : PENDING;
        // Dia inteiro não tem hora para aparecer na linha do tempo.
        Instant start = item.allDay() ? null : item.start();
        Integer minutes = item.allDay() ? null : positive(Duration.between(item.start(), item.end()).toMinutes());
        return new DayItem(
                EVENT + ":" + item.refId(), EVENT, item.refId(), item.title(), item.areaId(), null,
                start, minutes, status, null, false, false);
    }

    public static DayItem ofHabit(DayHabit habit) {
        String status = habit.status() == CheckinStatus.DONE
                ? DONE
                : habit.status() == CheckinStatus.SKIPPED ? SKIPPED : PENDING;
        return new DayItem(
                HABIT + ":" + habit.id(), HABIT, String.valueOf(habit.id()), habit.name(), habit.areaId(), null,
                null, null, status, null, false, false);
    }

    public static DayItem ofTask(TaskResponse task, LocalDate day, Instant from, Instant to, boolean focus) {
        boolean done = task.status() == StatusCategory.DONE;
        Instant scheduled = task.scheduledStart();
        boolean today = scheduled != null && !scheduled.isBefore(from) && scheduled.isBefore(to);
        boolean overdue = !done && task.dueDate() != null && task.dueDate().isBefore(day);
        return new DayItem(
                TASK + ":" + task.id(), TASK, String.valueOf(task.id()), task.title(), task.areaId(), null,
                today ? scheduled : null,
                task.estimateMinutes() == null ? null : positive(task.estimateMinutes()),
                done ? DONE : PENDING, task.priority(), focus, overdue);
    }

    private static Integer positive(long minutes) {
        return minutes > 0 ? Math.toIntExact(Math.min(minutes, Integer.MAX_VALUE)) : null;
    }
}
