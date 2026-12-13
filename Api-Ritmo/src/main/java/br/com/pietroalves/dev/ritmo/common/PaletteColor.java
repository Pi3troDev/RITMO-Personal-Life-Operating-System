package br.com.pietroalves.dev.ritmo.common;

import com.fasterxml.jackson.annotation.JsonValue;

/** Cores que atalhos e post-its podem ter. São nomes, não códigos: cada tema da tela define o tom. */
public enum PaletteColor implements DbEnum {
    JADE("jade"),
    VIOLET("violet"),
    SKY("sky"),
    CORAL("coral"),
    AMBER("amber"),
    GREEN("green"),
    PINK("pink"),
    GRAY("gray");

    private final String value;

    PaletteColor(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
