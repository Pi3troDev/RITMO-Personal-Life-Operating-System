package br.com.pietroalves.dev.ritmo.agenda.model;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.Instant;
import java.util.UUID;

/**
 * Os campos que o usuário edita em um evento. Já nasce validado: se o objeto existe, o horário e a
 * repetição estão corretos (as regras ficam aqui, não espalhadas pelos controllers).
 *
 * @param title           título
 * @param description     descrição
 * @param areaId          área da vida
 * @param start           início
 * @param end             término (depois do início)
 * @param allDay          dia inteiro
 * @param location        local
 * @param recurrence      regra de repetição aceita por {@link Recurrence}
 * @param reminderMinutes lembrar N minutos antes
 */
public record EventDetails(
        String title,
        String description,
        UUID areaId,
        Instant start,
        Instant end,
        boolean allDay,
        String location,
        String recurrence,
        Integer reminderMinutes) {

    public EventDetails {
        if (!end.isAfter(start)) {
            throw new InvalidRequestException("O término precisa ser depois do início.");
        }
        Recurrence.parse(recurrence); // só para validar; o resultado é recalculado quando precisa
        if (recurrence != null && recurrence.isBlank()) {
            recurrence = null;
        }
    }
}
