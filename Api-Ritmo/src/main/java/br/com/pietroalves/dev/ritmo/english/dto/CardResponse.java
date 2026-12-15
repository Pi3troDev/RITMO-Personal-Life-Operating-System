package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.english.model.CardKind;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCard;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Um cartão de vocabulário e o estado da sua revisão. */
public record CardResponse(
        UUID id,
        CardKind kind,
        String term,
        String meaning,
        String example,
        String note,
        List<String> tags,
        BigDecimal ease,
        int intervalDays,
        int reps,
        int lapses,
        LocalDate dueOn,
        LocalDate lastReviewedOn,
        Instant createdAt) {

    public static CardResponse from(EnglishCard card) {
        return new CardResponse(
                card.getId(),
                card.getKind(),
                card.getTerm(),
                card.getMeaning(),
                card.getExample(),
                card.getNote(),
                card.getTags(),
                card.getEase(),
                card.getIntervalDays(),
                card.getReps(),
                card.getLapses(),
                card.getDueOn(),
                card.getLastReviewedOn(),
                card.getCreatedAt());
    }
}
