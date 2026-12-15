package br.com.pietroalves.dev.ritmo.devspace.dto;

import java.time.Instant;
import java.util.UUID;

/** Um quadro na lista, sem o desenho. */
public record BoardSummaryResponse(
        UUID id, String name, long version, int nodeCount, Instant updatedAt, Instant createdAt) {}
