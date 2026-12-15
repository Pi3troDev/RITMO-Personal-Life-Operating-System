package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Áreas do mapa de habilidades. */
public enum SkillArea implements DbEnum {
    BACKEND("backend"),
    FRONTEND("frontend"),
    AWS("aws"),
    TOOLS("tools");

    private final String value;

    SkillArea(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
