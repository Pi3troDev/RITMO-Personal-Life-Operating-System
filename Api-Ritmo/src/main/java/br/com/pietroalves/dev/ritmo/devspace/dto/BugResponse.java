package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.devspace.model.BugEntry;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Um registro do diário de bugs. */
public record BugResponse(
        UUID id,
        String title,
        String problem,
        String cause,
        String solution,
        String code,
        String language,
        List<String> tags,
        UUID projectId,
        LocalDate solvedOn,
        Instant createdAt,
        Instant updatedAt) {

    public static BugResponse from(BugEntry bug) {
        return new BugResponse(
                bug.getId(),
                bug.getTitle(),
                bug.getProblem(),
                bug.getCause(),
                bug.getSolution(),
                bug.getCode(),
                bug.getLanguage(),
                bug.getTags(),
                bug.getProjectId(),
                bug.getSolvedOn(),
                bug.getCreatedAt(),
                bug.getUpdatedAt());
    }
}
