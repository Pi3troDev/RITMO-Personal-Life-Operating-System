package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link SkillArea} como texto. */
@Converter(autoApply = true)
public class SkillAreaConverter extends DbEnumConverter<SkillArea> {

    public SkillAreaConverter() {
        super(SkillArea.class);
    }
}
