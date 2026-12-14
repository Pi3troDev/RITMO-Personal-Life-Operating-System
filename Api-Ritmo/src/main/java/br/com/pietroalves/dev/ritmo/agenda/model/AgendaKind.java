package br.com.pietroalves.dev.ritmo.agenda.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** De onde vem um bloco da agenda: um compromisso fixo, uma tarefa com horário ou um evento do Google. */
public enum AgendaKind implements DbEnum {
    EVENT("event"),
    TASK("task"),
    /** Evento do Google Calendar do usuário (somente leitura). */
    GOOGLE("google");

    private final String value;

    AgendaKind(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
