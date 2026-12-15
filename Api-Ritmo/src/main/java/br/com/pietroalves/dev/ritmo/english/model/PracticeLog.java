package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.english.dto.PracticeRequest;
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

/** O registro de um período de prática de inglês (ouvir, ler, falar ou escrever). */
@Entity
@Table(name = "english_practice")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PracticeLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate day;

    private PracticeSkill skill;

    private int minutes;

    private String note;

    @CreationTimestamp
    private Instant createdAt;

    public PracticeLog(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro. */
    public void change(PracticeRequest request) {
        this.day = request.date();
        this.skill = request.skill();
        this.minutes = request.minutes();
        this.note = TextDefaults.orEmpty(request.note());
    }
}
