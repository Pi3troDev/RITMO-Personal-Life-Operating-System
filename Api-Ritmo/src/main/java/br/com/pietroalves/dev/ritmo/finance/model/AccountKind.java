package br.com.pietroalves.dev.ritmo.finance.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Para que serve a conta. Reserva e investimento ficam fora do disponível para gastar. */
public enum AccountKind implements DbEnum {
    CHECKING("checking"),
    CASH("cash"),
    RESERVE("reserve"),
    INVESTMENT("investment");

    private final String value;

    AccountKind(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
