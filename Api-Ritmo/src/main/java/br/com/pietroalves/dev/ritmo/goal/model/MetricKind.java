package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** O que o número conta: dinheiro (em centavos), horas ou unidades. */
public enum MetricKind implements DbEnum {
    MONEY("money"),
    HOURS("hours"),
    COUNT("count");

    private final String value;

    MetricKind(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
