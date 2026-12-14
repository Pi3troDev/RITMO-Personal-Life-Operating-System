package br.com.pietroalves.dev.ritmo.agenda.dto;

import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.model.Event;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.task.dto.TaskResponse;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Um bloco da agenda: uma ocorrência de evento (horário fixo) ou uma tarefa que ganhou horário.
 *
 * @param id              único por ocorrência: {@code tipo:id:início}
 * @param kind            evento ou tarefa
 * @param refId           id do evento, da tarefa ou do evento no Google
 * @param title           título
 * @param areaId          área da vida
 * @param start           início
 * @param end             término
 * @param allDay          dia inteiro
 * @param status          situação
 * @param recurring       pertence a uma série que se repete
 * @param conflict        cruza com outro bloco (calculado pelo servidor)
 * @param recurrence      regra de repetição (só eventos)
 * @param location        local (só eventos)
 * @param reminderMinutes lembrete (só eventos)
 */
public record AgendaItem(
        String id,
        AgendaKind kind,
        String refId,
        String title,
        UUID areaId,
        Instant start,
        Instant end,
        boolean allDay,
        EventStatus status,
        boolean recurring,
        boolean conflict,
        String recurrence,
        String location,
        Integer reminderMinutes) {

    /** Duração padrão de uma tarefa agendada sem estimativa. */
    static final Duration DEFAULT_TASK_DURATION = Duration.ofMinutes(30);

    public static AgendaItem ofEvent(Event event, Instant start, Instant end) {
        return new AgendaItem(
                "event:" + event.getId() + ":" + start,
                AgendaKind.EVENT,
                String.valueOf(event.getId()),
                event.getTitle(),
                event.getAreaId(),
                start,
                end,
                event.isAllDay(),
                event.getStatus(),
                event.getRecurrence() != null,
                false,
                event.getRecurrence(),
                event.getLocation(),
                event.getReminderMinutes());
    }

    public static AgendaItem ofTask(TaskResponse task) {
        Duration length = task.estimateMinutes() == null
                ? DEFAULT_TASK_DURATION
                : Duration.ofMinutes(task.estimateMinutes());
        return new AgendaItem(
                "task:" + task.id() + ":" + task.scheduledStart(),
                AgendaKind.TASK,
                String.valueOf(task.id()),
                task.title(),
                task.areaId(),
                task.scheduledStart(),
                task.scheduledStart().plus(length),
                false,
                task.status() == StatusCategory.DONE ? EventStatus.DONE : EventStatus.SCHEDULED,
                false,
                false,
                null,
                null,
                null);
    }

    /** Evento do Google: horário fixo, sem área, e só para ver (quem edita é o Google). */
    public static AgendaItem ofGoogle(GoogleEvent event) {
        return new AgendaItem(
                "google:" + event.id() + ":" + event.start(),
                AgendaKind.GOOGLE,
                event.id(),
                event.title(),
                null,
                event.start(),
                event.end(),
                event.allDay(),
                EventStatus.SCHEDULED,
                false,
                false,
                null,
                event.location(),
                null);
    }

    public AgendaItem withConflict() {
        return new AgendaItem(
                id, kind, refId, title, areaId, start, end, allDay, status, recurring, true, recurrence, location,
                reminderMinutes);
    }
}
