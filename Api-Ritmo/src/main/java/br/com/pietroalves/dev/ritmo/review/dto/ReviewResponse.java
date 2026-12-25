package br.com.pietroalves.dev.ritmo.review.dto;

import br.com.pietroalves.dev.ritmo.review.model.Review;
import br.com.pietroalves.dev.ritmo.review.model.ReviewType;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Uma revisão salva. {@code completedAt} nulo quer dizer rascunho. */
public record ReviewResponse(
        UUID id,
        ReviewType type,
        LocalDate periodStart,
        LocalDate periodEnd,
        String wentWell,
        String improve,
        String nextFocus,
        Instant completedAt,
        Instant updatedAt) {

    public static ReviewResponse from(Review review) {
        return new ReviewResponse(
                review.getId(),
                review.getType(),
                review.getPeriodStart(),
                review.getPeriodEnd(),
                review.getWentWell(),
                review.getImprove(),
                review.getNextFocus(),
                review.getCompletedAt(),
                review.getUpdatedAt());
    }
}
