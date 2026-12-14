package br.com.pietroalves.dev.ritmo.agenda.dto;

import br.com.pietroalves.dev.ritmo.agenda.model.Event;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import java.time.Instant;
import java.util.UUID;

/**
 * Evento como a API devolve.
 *
 * @param id              id
 * @param title           título
 * @param description     descrição
 * @param areaId          área da vida (pode ser nula)
 * @param start           início
 * @param end             término
 * @param allDay          dia inteiro
 * @param location        local
 * @param recurrence      regra de repetição (nula = não repete)
 * @param reminderMinutes lembrar N minutos antes (nulo = sem lembrete)
 * @param status          situação
 * @param createdAt       criado em
 */
public record EventResponse(
        UUID id,
        String title,
        String description,
        UUID areaId,
        Instant start,
        Instant end,
        boolean allDay,
        String location,
        String recurrence,
        Integer reminderMinutes,
        EventStatus status,
        Instant createdAt) {

    public static EventResponse from(Event e) {
        return new EventResponse(
                e.getId(),
                e.getTitle(),
                e.getDescription(),
                e.getAreaId(),
                e.getStartsAt(),
                e.getEndsAt(),
                e.isAllDay(),
                e.getLocation(),
                e.getRecurrence(),
                e.getReminderMinutes(),
                e.getStatus(),
                e.getCreatedAt());
    }
}
