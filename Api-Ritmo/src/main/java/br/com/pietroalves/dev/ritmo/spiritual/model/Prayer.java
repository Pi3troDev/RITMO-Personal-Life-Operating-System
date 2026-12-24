package br.com.pietroalves.dev.ritmo.spiritual.model;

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

/** Um pedido de oração. Garante sozinho que a situação e a data de resposta combinam. */
@Entity
@Table(name = "prayer_requests")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Prayer {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String title;

    private String details;

    private PrayerStatus status;

    private String testimony;

    private LocalDate answeredOn;

    @CreationTimestamp
    private Instant createdAt;

    public Prayer(UUID userId) {
        this.userId = userId;
        this.status = PrayerStatus.ACTIVE;
    }

    /**
     * Aplica o formulário inteiro. Ao virar respondido guarda o dia; arquivar o mantém; voltar a
     * ativo o apaga (o texto do testemunho fica, para não se perder).
     */
    public void change(String newTitle, String newDetails, PrayerStatus next, String newTestimony, LocalDate today) {
        this.title = newTitle;
        this.details = newDetails;
        this.testimony = newTestimony;
        this.status = next;
        if (next == PrayerStatus.ANSWERED && answeredOn == null) {
            answeredOn = today;
        } else if (next == PrayerStatus.ACTIVE) {
            answeredOn = null;
        }
    }
}
