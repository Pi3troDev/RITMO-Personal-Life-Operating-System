package br.com.pietroalves.dev.ritmo.agenda.dto;

import br.com.pietroalves.dev.ritmo.agenda.model.EventDetails;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

/**
 * Dados para criar um evento.
 *
 * @param title           título (obrigatório)
 * @param description     descrição
 * @param areaId          área da vida
 * @param start           início (obrigatório)
 * @param end             término (obrigatório, depois do início)
 * @param allDay          dia inteiro (padrão: não)
 * @param location        local
 * @param recurrence      repetição: {@code FREQ=DAILY}, {@code FREQ=WEEKLY} ou com {@code BYDAY=MO,TU,...}
 * @param reminderMinutes lembrar N minutos antes (até 4 semanas)
 */
public record CreateEventRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 5_000) String description,
        UUID areaId,
        @NotNull Instant start,
        @NotNull Instant end,
        Boolean allDay,
        @Size(max = 200) String location,
        @Size(max = 100) String recurrence,
        @PositiveOrZero @Max(40_320) Integer reminderMinutes) {

    public EventDetails toDetails() {
        return new EventDetails(
                title.strip(), description, areaId, start, end, Boolean.TRUE.equals(allDay), location, recurrence,
                reminderMinutes);
    }
}
