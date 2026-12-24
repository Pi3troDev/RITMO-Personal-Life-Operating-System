package br.com.pietroalves.dev.ritmo.health.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** O tipo de atividade física. */
public enum WorkoutType implements DbEnum {
    STRENGTH("strength"),
    WALK("walk"),
    CARDIO("cardio"),
    OTHER("other");

    private final String value;

    WorkoutType(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
