package br.com.pietroalves.dev.ritmo.agenda.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** Compromisso ou bloco de tempo na agenda. Um evento recorrente é uma linha só (veja {@link Recurrence}). */
@Entity
@Table(name = "events")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID areaId;

    private String title;

    private String description;

    private String location;

    private Instant startsAt;

    private Instant endsAt;

    private boolean allDay;

    private String recurrence;

    private Integer reminderMinutes;

    private EventStatus status = EventStatus.SCHEDULED;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public Event(UUID userId, EventDetails details) {
        this.userId = userId;
        apply(details, EventStatus.SCHEDULED);
    }

    /** Troca todos os campos editáveis de uma vez (a edição da API substitui o evento inteiro). */
    public void apply(EventDetails details, EventStatus newStatus) {
        this.title = details.title();
        this.description = details.description();
        this.areaId = details.areaId();
        this.startsAt = details.start();
        this.endsAt = details.end();
        this.allDay = details.allDay();
        this.location = details.location();
        this.recurrence = details.recurrence();
        this.reminderMinutes = details.reminderMinutes();
        this.status = newStatus;
    }

    /** A regra de repetição pronta para uso, ou {@code null} se o evento não repete. */
    public Recurrence recurrenceRule() {
        return Recurrence.parse(recurrence);
    }
}
