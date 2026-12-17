package br.com.pietroalves.dev.ritmo.reading.model;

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

/** Um trecho que a pessoa quis guardar, com o comentário dela. */
@Entity
@Table(name = "book_quotes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BookQuote {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID bookId;

    private String text;

    private Integer page;

    private String comment;

    @CreationTimestamp
    private Instant createdAt;

    public BookQuote(UUID bookId, String text, Integer page, String comment) {
        this.bookId = bookId;
        this.text = text;
        this.page = page;
        this.comment = comment;
    }
}
