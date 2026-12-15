package br.com.pietroalves.dev.ritmo.study.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link TopicStatus} como texto. */
@Converter(autoApply = true)
public class TopicStatusConverter extends DbEnumConverter<TopicStatus> {

    public TopicStatusConverter() {
        super(TopicStatus.class);
    }
}
