package br.com.pietroalves.dev.ritmo.study.dto;

import br.com.pietroalves.dev.ritmo.study.model.StudyTopic;
import br.com.pietroalves.dev.ritmo.study.model.TopicStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Um tópico. */
public record TopicResponse(
        UUID id,
        UUID trackId,
        String title,
        TopicStatus status,
        LocalDate plannedFor,
        String link,
        Instant completedAt,
        Instant createdAt) {

    public static TopicResponse from(StudyTopic topic) {
        return new TopicResponse(
                topic.getId(),
                topic.getTrackId(),
                topic.getTitle(),
                topic.getStatus(),
                topic.getPlannedFor(),
                topic.getLink(),
                topic.getCompletedAt(),
                topic.getCreatedAt());
    }
}
