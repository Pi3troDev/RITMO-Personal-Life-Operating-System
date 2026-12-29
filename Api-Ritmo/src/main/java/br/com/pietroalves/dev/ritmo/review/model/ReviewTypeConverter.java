package br.com.pietroalves.dev.ritmo.review.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link ReviewType} como texto no banco. */
@Converter(autoApply = true)
public class ReviewTypeConverter extends DbEnumConverter<ReviewType> {

    public ReviewTypeConverter() {
        super(ReviewType.class);
    }
}
