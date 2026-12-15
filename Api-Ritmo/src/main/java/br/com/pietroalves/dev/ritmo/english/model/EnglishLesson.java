package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.english.dto.LessonRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** O que o usuário aprendeu numa aula de conversação (a aula em si é um evento do Google Calendar). */
@Entity
@Table(name = "english_lessons")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EnglishLesson {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate day;

    private String title;

    private int minutes;

    private String eventRef;

    private String learned;

    private String mistakes;

    private String nextSteps;

    private Integer rating;

    @CreationTimestamp
    private Instant createdAt;

    public EnglishLesson(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro. {@code eventRef} em branco vira nulo. */
    public void change(LessonRequest request) {
        this.day = request.date();
        this.title = request.title().strip();
        this.minutes = request.minutes();
        this.eventRef = normalizeEventRef(request.eventRef());
        this.learned = TextDefaults.orEmpty(request.learned());
        this.mistakes = TextDefaults.orEmpty(request.mistakes());
        this.nextSteps = TextDefaults.orEmpty(request.nextSteps());
        this.rating = request.rating();
    }

    /** Tira as pontas em branco; vazio vira nulo (aula sem evento na agenda). */
    public static String normalizeEventRef(String eventRef) {
        return TextDefaults.orNull(eventRef);
    }
}
