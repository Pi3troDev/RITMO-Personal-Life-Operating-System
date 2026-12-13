package br.com.pietroalves.dev.ritmo.common;

import jakarta.persistence.Converter;

/** Grava {@link PaletteColor} como texto. */
@Converter(autoApply = true)
public class PaletteColorConverter extends DbEnumConverter<PaletteColor> {

    public PaletteColorConverter() {
        super(PaletteColor.class);
    }
}
