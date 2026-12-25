package br.com.pietroalves.dev.ritmo.notification.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** O que a pessoa fez com um aviso. */
public enum NoticeAction implements DbEnum {
    READ("read"),
    DISMISSED("dismissed");

    private final String value;

    NoticeAction(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
