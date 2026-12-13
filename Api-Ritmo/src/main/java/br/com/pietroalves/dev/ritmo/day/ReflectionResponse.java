package br.com.pietroalves.dev.ritmo.day;

import java.time.Instant;
import java.time.LocalDate;

/** Reflexão como a API devolve. */
public record ReflectionResponse(
        LocalDate date,
        String accomplished,
        String pending,
        String learned,
        String improve,
        Mood mood,
        Instant updatedAt) {

    static ReflectionResponse from(DailyReflection r) {
        return new ReflectionResponse(
                r.getDay(),
                r.getAccomplished(),
                r.getPending(),
                r.getLearned(),
                r.getImprove(),
                r.getMood(),
                r.getUpdatedAt());
    }
}
