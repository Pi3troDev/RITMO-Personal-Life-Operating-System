package br.com.pietroalves.dev.ritmo.shortcut;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import com.fasterxml.jackson.annotation.JsonValue;

/** Cores que um atalho pode ter. São nomes, não códigos: cada tema da tela define o tom. */
public enum ShortcutColor implements DbEnum {
    JADE("jade"),
    VIOLET("violet"),
    SKY("sky"),
    CORAL("coral"),
    AMBER("amber"),
    GREEN("green"),
    PINK("pink"),
    GRAY("gray");

    private final String value;

    ShortcutColor(String value) {
        this.value = value;
    }

    @Override
    @JsonValue
    public String value() {
        return value;
    }
}
