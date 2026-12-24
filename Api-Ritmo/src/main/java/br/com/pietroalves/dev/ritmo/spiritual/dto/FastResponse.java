package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.Fast;
import java.time.Instant;
import java.util.UUID;

/** Um jejum registrado. */
public record FastResponse(UUID id, String type, Instant startedAt, Instant endedAt, String purpose, String notes) {

    public static FastResponse from(Fast fast) {
        return new FastResponse(
                fast.getId(),
                fast.getType(),
                fast.getStartedAt(),
                fast.getEndedAt(),
                fast.getPurpose(),
                fast.getNotes());
    }
}
