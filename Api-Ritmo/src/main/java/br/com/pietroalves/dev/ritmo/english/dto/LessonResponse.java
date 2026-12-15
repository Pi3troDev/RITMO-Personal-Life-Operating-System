package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.english.model.EnglishLesson;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** O registro de uma aula. */
public record LessonResponse(
        UUID id,
        LocalDate date,
        String title,
        int minutes,
        String eventRef,
        String learned,
        String mistakes,
        String nextSteps,
        Integer rating,
        Instant createdAt) {

    public static LessonResponse from(EnglishLesson lesson) {
        return new LessonResponse(
                lesson.getId(),
                lesson.getDay(),
                lesson.getTitle(),
                lesson.getMinutes(),
                lesson.getEventRef(),
                lesson.getLearned(),
                lesson.getMistakes(),
                lesson.getNextSteps(),
                lesson.getRating(),
                lesson.getCreatedAt());
    }
}
