package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.SavedVerse;
import java.time.Instant;
import java.util.UUID;

/** Um versículo guardado. */
public record VerseResponse(UUID id, String reference, String text, String note, Instant createdAt) {

    public static VerseResponse from(SavedVerse verse) {
        return new VerseResponse(
                verse.getId(), verse.getReference(), verse.getText(), verse.getNote(), verse.getCreatedAt());
    }
}
