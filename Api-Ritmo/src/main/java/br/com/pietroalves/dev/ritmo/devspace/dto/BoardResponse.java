package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.devspace.model.DevBoard;
import java.time.Instant;
import java.util.UUID;

/** Um quadro aberto, com o desenho. */
public record BoardResponse(
        UUID id,
        String name,
        long version,
        int nodeCount,
        Instant updatedAt,
        Instant createdAt,
        BoardDocument document) {

    public static BoardResponse from(DevBoard board, BoardDocument document) {
        return new BoardResponse(
                board.getId(),
                board.getName(),
                board.getVersion(),
                board.getNodeCount(),
                board.getUpdatedAt(),
                board.getCreatedAt(),
                document);
    }
}
