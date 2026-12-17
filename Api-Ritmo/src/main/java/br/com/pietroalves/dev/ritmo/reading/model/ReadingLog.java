package br.com.pietroalves.dev.ritmo.reading.model;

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

/** O que se leu de um livro em um dia: da página em que o dia começou até onde parou. */
@Entity
@Table(name = "reading_logs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReadingLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID bookId;

    private LocalDate readOn;

    private int startPage;

    private int endPage;

    @CreationTimestamp
    private Instant createdAt;

    public ReadingLog(UUID userId, UUID bookId, LocalDate readOn, int startPage, int endPage) {
        this.userId = userId;
        this.bookId = bookId;
        this.readOn = readOn;
        this.startPage = startPage;
        this.endPage = endPage;
    }

    public void stoppedAt(int page) {
        this.endPage = page;
    }

    public int pages() {
        return endPage - startPage;
    }
}
