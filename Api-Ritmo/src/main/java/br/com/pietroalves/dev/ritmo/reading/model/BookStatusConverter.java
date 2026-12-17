package br.com.pietroalves.dev.ritmo.reading.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link BookStatus} como texto. */
@Converter(autoApply = true)
public class BookStatusConverter extends DbEnumConverter<BookStatus> {

    public BookStatusConverter() {
        super(BookStatus.class);
    }
}
