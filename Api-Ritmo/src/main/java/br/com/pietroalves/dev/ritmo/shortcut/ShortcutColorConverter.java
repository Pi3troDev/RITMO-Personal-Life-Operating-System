package br.com.pietroalves.dev.ritmo.shortcut;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link ShortcutColor} como texto. */
@Converter(autoApply = true)
public class ShortcutColorConverter extends DbEnumConverter<ShortcutColor> {

    public ShortcutColorConverter() {
        super(ShortcutColor.class);
    }
}
