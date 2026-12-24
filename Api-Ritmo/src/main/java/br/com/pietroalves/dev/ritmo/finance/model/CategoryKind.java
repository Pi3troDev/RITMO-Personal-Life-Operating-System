package br.com.pietroalves.dev.ritmo.finance.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Uma categoria é de entrada ou de saída. */
public enum CategoryKind implements DbEnum {
    INCOME("income"),
    EXPENSE("expense");

    private final String value;

    CategoryKind(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
