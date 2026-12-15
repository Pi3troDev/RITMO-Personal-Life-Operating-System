package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.devspace.model.ProjectIdea;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Uma ideia de projeto. */
public record IdeaResponse(
        UUID id, String title, String description, List<String> stack, UUID projectId, Instant createdAt) {

    public static IdeaResponse from(ProjectIdea idea) {
        return new IdeaResponse(
                idea.getId(),
                idea.getTitle(),
                idea.getDescription(),
                idea.getStack(),
                idea.getProjectId(),
                idea.getCreatedAt());
    }
}
