package br.com.pietroalves.dev.ritmo.agenda.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Situação de um evento da agenda. */
public enum EventStatus implements DbEnum {
    SCHEDULED("scheduled"),
    DONE("done"),
    CANCELLED("cancelled");

    private final String value;

    EventStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
