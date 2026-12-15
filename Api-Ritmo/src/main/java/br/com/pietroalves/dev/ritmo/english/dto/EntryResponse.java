package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.english.model.WritingEntry;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Um texto do diário de escrita. */
public record EntryResponse(
        UUID id,
        LocalDate date,
        String prompt,
        String text,
        int wordCount,
        Instant createdAt,
        Instant updatedAt) {

    public static EntryResponse from(WritingEntry entry) {
        return new EntryResponse(
                entry.getId(),
                entry.getDay(),
                entry.getPrompt(),
                entry.getText(),
                entry.getWordCount(),
                entry.getCreatedAt(),
                entry.getUpdatedAt());
    }
}
