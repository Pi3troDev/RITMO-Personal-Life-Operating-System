package br.com.pietroalves.dev.ritmo.devspace.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** As formas que um quadro aceita. Só existem no desenho (JSON), não em coluna do banco. */
public enum NodeType {
    BOX("box"),
    DIAMOND("diamond"),
    CIRCLE("circle"),
    DATABASE("database"),
    QUEUE("queue"),
    CLOUD("cloud"),
    NOTE("note"),
    TEXT("text"),
    FRAME_PHONE("frame-phone"),
    FRAME_BROWSER("frame-browser"),
    BUTTON("button"),
    INPUT("input");

    private final String value;

    NodeType(String value) {
        this.value = value;
    }

    @JsonValue
    public String value() {
        return value;
    }

    /** Só o nome exato vale: um número não é aceito como posição do enum. */
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static NodeType from(String value) {
        for (NodeType type : values()) {
            if (type.value.equals(value)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Tipo de forma desconhecido.");
    }
}
