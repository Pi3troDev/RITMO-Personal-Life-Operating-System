package br.com.pietroalves.dev.ritmo.habit.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** O registro de um dia: feito, em parte ou dia de folga. */
public enum CheckinStatus implements DbEnum {
    DONE("done"),
    PARTIAL("partial"),
    SKIPPED("skipped");

    private final String value;

    CheckinStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
