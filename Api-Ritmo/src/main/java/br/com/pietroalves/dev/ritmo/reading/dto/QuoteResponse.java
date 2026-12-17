package br.com.pietroalves.dev.ritmo.reading.dto;

import br.com.pietroalves.dev.ritmo.reading.model.BookQuote;
import java.time.Instant;
import java.util.UUID;

/** Um trecho guardado. */
public record QuoteResponse(UUID id, String text, Integer page, String comment, Instant createdAt) {

    public static QuoteResponse from(BookQuote quote) {
        return new QuoteResponse(
                quote.getId(), quote.getText(), quote.getPage(), quote.getComment(), quote.getCreatedAt());
    }
}
