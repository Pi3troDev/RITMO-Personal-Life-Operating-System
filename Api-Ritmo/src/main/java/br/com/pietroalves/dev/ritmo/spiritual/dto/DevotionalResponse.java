package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.Devotional;
import java.time.LocalDate;
import java.util.UUID;

/** O devocional de um dia. */
public record DevotionalResponse(UUID id, LocalDate date, String passage, String message, String application) {

    public static DevotionalResponse from(Devotional devotional) {
        return new DevotionalResponse(
                devotional.getId(),
                devotional.getDay(),
                devotional.getPassage(),
                devotional.getMessage(),
                devotional.getApplication());
    }
}
