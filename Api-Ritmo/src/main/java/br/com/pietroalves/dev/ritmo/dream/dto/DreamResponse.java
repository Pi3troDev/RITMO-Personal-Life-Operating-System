package br.com.pietroalves.dev.ritmo.dream.dto;

import br.com.pietroalves.dev.ritmo.dream.model.Dream;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Um sonho do mural.
 *
 * @param progress     0 a 100, calculado pelo servidor
 * @param imageVersion muda a cada troca de foto; nulo quando não há foto
 */
public record DreamResponse(
        UUID id,
        String title,
        String why,
        LocalDate targetDate,
        UUID goalId,
        int manualProgress,
        int progress,
        Instant achievedAt,
        boolean hasImage,
        UUID imageVersion,
        Instant createdAt) {

    public static DreamResponse from(Dream dream, int progress) {
        return new DreamResponse(
                dream.getId(),
                dream.getTitle(),
                dream.getWhy(),
                dream.getTargetDate(),
                dream.getGoalId(),
                dream.getManualProgress(),
                progress,
                dream.getAchievedAt(),
                dream.getImageVersion() != null,
                dream.getImageVersion(),
                dream.getCreatedAt());
    }
}
