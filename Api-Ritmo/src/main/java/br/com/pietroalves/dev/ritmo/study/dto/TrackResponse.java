package br.com.pietroalves.dev.ritmo.study.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.study.model.StudyTrack;
import br.com.pietroalves.dev.ritmo.study.model.TrackStatus;
import java.time.Instant;
import java.util.UUID;

/**
 * Uma trilha com o tempo estudado e o andamento dos tópicos.
 *
 * @param minutesThisWeek minutos da semana (segunda a domingo) da data pedida
 */
public record TrackResponse(
        UUID id,
        String name,
        String description,
        PaletteColor color,
        UUID goalId,
        Integer weeklyTargetMinutes,
        TrackStatus status,
        long minutesTotal,
        long minutesThisWeek,
        long topicsTotal,
        long topicsDone,
        Instant createdAt) {

    public static TrackResponse from(
            StudyTrack track, long minutesTotal, long minutesThisWeek, long topicsTotal, long topicsDone) {
        return new TrackResponse(
                track.getId(),
                track.getName(),
                track.getDescription(),
                track.getColor(),
                track.getGoalId(),
                track.getWeeklyTargetMinutes(),
                track.getStatus(),
                minutesTotal,
                minutesThisWeek,
                topicsTotal,
                topicsDone,
                track.getCreatedAt());
    }
}
