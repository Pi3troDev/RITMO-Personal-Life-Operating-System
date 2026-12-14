package br.com.pietroalves.dev.ritmo.day.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link Mood} como texto. */
@Converter(autoApply = true)
public class MoodConverter extends DbEnumConverter<Mood> {

    public MoodConverter() {
        super(Mood.class);
    }
}
