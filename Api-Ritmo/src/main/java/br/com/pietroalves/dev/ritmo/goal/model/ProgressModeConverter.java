package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link ProgressMode} como texto. */
@Converter(autoApply = true)
public class ProgressModeConverter extends DbEnumConverter<ProgressMode> {

    public ProgressModeConverter() {
        super(ProgressMode.class);
    }
}
