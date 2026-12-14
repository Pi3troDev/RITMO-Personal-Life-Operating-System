package br.com.pietroalves.dev.ritmo.goal.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link MetricKind} como texto. */
@Converter(autoApply = true)
public class MetricKindConverter extends DbEnumConverter<MetricKind> {

    public MetricKindConverter() {
        super(MetricKind.class);
    }
}
