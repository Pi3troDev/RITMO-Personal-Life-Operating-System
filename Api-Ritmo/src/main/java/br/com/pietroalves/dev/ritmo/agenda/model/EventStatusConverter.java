package br.com.pietroalves.dev.ritmo.agenda.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Converte {@link EventStatus} de/para o texto do banco. */
@Converter(autoApply = true)
public class EventStatusConverter extends DbEnumConverter<EventStatus> {

    public EventStatusConverter() {
        super(EventStatus.class);
    }
}
