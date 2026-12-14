package br.com.pietroalves.dev.ritmo.task.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Converte {@link StatusCategory} de/para o texto do banco. */
@Converter(autoApply = true)
public class StatusCategoryConverter extends DbEnumConverter<StatusCategory> {

    public StatusCategoryConverter() {
        super(StatusCategory.class);
    }
}
