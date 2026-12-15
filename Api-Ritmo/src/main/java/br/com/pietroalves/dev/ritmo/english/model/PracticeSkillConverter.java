package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link PracticeSkill} como texto. */
@Converter(autoApply = true)
public class PracticeSkillConverter extends DbEnumConverter<PracticeSkill> {

    public PracticeSkillConverter() {
        super(PracticeSkill.class);
    }
}
