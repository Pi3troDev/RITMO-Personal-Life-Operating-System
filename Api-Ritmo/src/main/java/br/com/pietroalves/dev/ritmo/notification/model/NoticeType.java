package br.com.pietroalves.dev.ritmo.notification.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Os tipos de aviso que a pessoa pode ligar ou desligar. */
public enum NoticeType implements DbEnum {
    TASK("task"),
    EVENT("event"),
    ENGLISH("english"),
    HABIT("habit"),
    BILL("bill"),
    GOAL("goal"),
    FINANCE_GOAL("finance_goal");

    private final String value;

    NoticeType(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
