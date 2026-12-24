package br.com.pietroalves.dev.ritmo.spiritual.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O devocional de um dia: a passagem, o que Deus falou e a aplicação. */
@Entity
@Table(name = "devotionals")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Devotional {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate day;

    private String passage;

    private String message;

    private String application;

    public Devotional(UUID userId, LocalDate day) {
        this.userId = userId;
        this.day = day;
    }

    public void change(String newPassage, String newMessage, String newApplication) {
        this.passage = newPassage;
        this.message = newMessage;
        this.application = newApplication;
    }
}
