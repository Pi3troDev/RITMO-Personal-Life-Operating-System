package br.com.pietroalves.dev.ritmo.study.dto;

import br.com.pietroalves.dev.ritmo.study.model.StudySession;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Uma sessão de estudo. */
public record StudySessionResponse(
        UUID id,
        UUID trackId,
        UUID topicId,
        LocalDate date,
        int minutes,
        String title,
        String notes,
        Instant createdAt) {

    public static StudySessionResponse from(StudySession session) {
        return new StudySessionResponse(
                session.getId(),
                session.getTrackId(),
                session.getTopicId(),
                session.getDay(),
                session.getMinutes(),
                session.getTitle(),
                session.getNotes(),
                session.getCreatedAt());
    }
}
