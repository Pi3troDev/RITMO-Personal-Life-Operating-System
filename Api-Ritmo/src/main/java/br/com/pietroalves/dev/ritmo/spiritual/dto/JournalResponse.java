package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.GratitudeEntry;
import java.time.LocalDate;
import java.util.UUID;

/** Uma anotação de gratidão. */
public record JournalResponse(UUID id, LocalDate date, String text) {

    public static JournalResponse from(GratitudeEntry entry) {
        return new JournalResponse(entry.getId(), entry.getDay(), entry.getText());
    }
}
