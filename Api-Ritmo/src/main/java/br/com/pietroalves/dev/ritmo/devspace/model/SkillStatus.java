package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Em que pé está uma habilidade. */
public enum SkillStatus implements DbEnum {
    NOT_STARTED("not_started"),
    STUDYING("studying"),
    KNOWN("known");

    private final String value;

    SkillStatus(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
