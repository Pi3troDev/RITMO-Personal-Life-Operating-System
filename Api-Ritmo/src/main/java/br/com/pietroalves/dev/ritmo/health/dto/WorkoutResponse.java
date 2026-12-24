package br.com.pietroalves.dev.ritmo.health.dto;

import br.com.pietroalves.dev.ritmo.health.model.WorkoutLog;
import br.com.pietroalves.dev.ritmo.health.model.WorkoutType;
import java.time.LocalDate;
import java.util.UUID;

/** Um treino ou caminhada feitos. */
public record WorkoutResponse(
        UUID id,
        LocalDate date,
        WorkoutType type,
        String title,
        int durationMinutes,
        Integer distanceMeters,
        Integer effort,
        String notes) {

    public static WorkoutResponse from(WorkoutLog log) {
        return new WorkoutResponse(
                log.getId(),
                log.getDoneOn(),
                log.getType(),
                log.getTitle(),
                log.getDurationMinutes(),
                log.getDistanceMeters(),
                log.getEffort(),
                log.getNotes());
    }
}
