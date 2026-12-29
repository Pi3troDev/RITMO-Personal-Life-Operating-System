package br.com.pietroalves.dev.ritmo.review.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Revisão da semana ou do mês. */
public enum ReviewType implements DbEnum {
    WEEKLY("weekly"),
    MONTHLY("monthly");

    private final String value;

    ReviewType(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
