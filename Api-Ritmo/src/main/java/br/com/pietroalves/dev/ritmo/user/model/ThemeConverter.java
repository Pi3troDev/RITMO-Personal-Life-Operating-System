package br.com.pietroalves.dev.ritmo.user.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Traduz {@code Theme.DARK} (Java) para {@code 'dark'} (banco) e vice-versa. */
@Converter(autoApply = true) // vale para todo campo do tipo Theme
public class ThemeConverter extends DbEnumConverter<Theme> {

    public ThemeConverter() {
        super(Theme.class);
    }
}
