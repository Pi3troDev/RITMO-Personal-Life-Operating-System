package br.com.pietroalves.dev.ritmo.agenda.dto;

import br.com.pietroalves.dev.ritmo.agenda.model.EventDetails;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

/**
 * Dados para editar um evento. A edição substitui o evento inteiro (como PUT), então todos os campos
 * obrigatórios precisam vir de novo.
 *
 * @param title           título
 * @param description     descrição
 * @param areaId          área da vida
 * @param start           início
 * @param end             término (depois do início)
 * @param allDay          dia inteiro
 * @param location        local
 * @param recurrence      repetição (veja {@link CreateEventRequest})
 * @param reminderMinutes lembrar N minutos antes
 * @param status          situação: scheduled, done ou cancelled (se ausente, mantém a atual)
 */
public record UpdateEventRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 5_000) String description,
        UUID areaId,
        @NotNull Instant start,
        @NotNull Instant end,
        Boolean allDay,
        @Size(max = 200) String location,
        @Size(max = 100) String recurrence,
        @PositiveOrZero @Max(40_320) Integer reminderMinutes,
        EventStatus status) {

    public EventDetails toDetails() {
        return new EventDetails(
                title.strip(), description, areaId, start, end, Boolean.TRUE.equals(allDay), location, recurrence,
                reminderMinutes);
    }
}
