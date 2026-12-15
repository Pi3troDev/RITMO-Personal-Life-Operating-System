package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link EnglishLevel} como texto. */
@Converter(autoApply = true)
public class EnglishLevelConverter extends DbEnumConverter<EnglishLevel> {

    public EnglishLevelConverter() {
        super(EnglishLevel.class);
    }
}
