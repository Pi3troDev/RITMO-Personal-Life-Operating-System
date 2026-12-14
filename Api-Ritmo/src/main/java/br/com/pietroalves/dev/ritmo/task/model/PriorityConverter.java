package br.com.pietroalves.dev.ritmo.task.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Converte {@link Priority} de/para o texto do banco. */
@Converter(autoApply = true)
public class PriorityConverter extends DbEnumConverter<Priority> {

    public PriorityConverter() {
        super(Priority.class);
    }
}
