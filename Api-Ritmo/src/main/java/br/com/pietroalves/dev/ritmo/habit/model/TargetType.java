package br.com.pietroalves.dev.ritmo.habit.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Como o hábito é medido: só marcar, minutos ou quantidade. */
public enum TargetType implements DbEnum {
    CHECK("check"),
    DURATION("duration"),
    QUANTITY("quantity");

    private final String value;

    TargetType(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
