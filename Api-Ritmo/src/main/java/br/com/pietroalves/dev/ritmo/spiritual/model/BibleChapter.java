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

/** Um capítulo que a pessoa marcou como lido. Gravado pela consulta do repositório. */
@Entity
@Table(name = "bible_chapters")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BibleChapter {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String book;

    private int chapter;

    private LocalDate readOn;

    public BibleChapter(UUID userId, String book, int chapter, LocalDate readOn) {
        this.userId = userId;
        this.book = book;
        this.chapter = chapter;
        this.readOn = readOn;
    }
}
