package br.com.pietroalves.dev.ritmo.health.model;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import java.time.Instant;
import java.time.LocalDate;
import org.hibernate.annotations.CreationTimestamp;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Uma refeição anotada. */
@Entity
@Table(name = "meals")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Meal {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate eatenOn;

    private MealKind kind;

    private String description;

    @CreationTimestamp
    private Instant createdAt;

    public Meal(UUID userId) {
        this.userId = userId;
    }

    public void change(LocalDate date, MealKind newKind, String newDescription) {
        this.eatenOn = date;
        this.kind = newKind;
        this.description = newDescription.strip();
    }
}
