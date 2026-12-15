package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link SkillStatus} como texto. */
@Converter(autoApply = true)
public class SkillStatusConverter extends DbEnumConverter<SkillStatus> {

    public SkillStatusConverter() {
        super(SkillStatus.class);
    }
}
