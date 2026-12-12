package br.com.pietroalves.dev.ritmo.agenda;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** De onde vem um bloco da agenda: um compromisso fixo ou uma tarefa com horário. */
public enum AgendaKind implements DbEnum {
    EVENT("event"),
    TASK("task");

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
