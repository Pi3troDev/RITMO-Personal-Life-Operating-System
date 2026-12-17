package br.com.pietroalves.dev.ritmo.reading.model;

import br.com.pietroalves.dev.ritmo.reading.dto.BookRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Um livro da estante. Garante sozinho que a página, a situação e as datas combinam. */
@Entity
@Table(name = "books")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Book {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String title;

    private String author;

    private String category;

    private int totalPages;

    private int currentPage;

    private BookStatus status;

    private String link;

    private String notes;

    private Integer rating;

    private LocalDate startedOn;

    private LocalDate finishedOn;

    private UUID coverVersion;

    @CreationTimestamp
    private Instant createdAt;

    /**
     * Um livro novo. A página informada é onde a pessoa já estava: não conta como lida hoje.
     *
     * @param currentPage de 0 até o total
     */
    public Book(UUID userId, int currentPage) {
        this.userId = userId;
        this.currentPage = currentPage;
    }

    /** Aplica o formulário inteiro (menos a página, que muda por {@link #moveTo}). */
    public void change(BookRequest request, LocalDate today) {
        this.title = request.title().strip();
        this.author = strip(request.author());
        this.category = strip(request.category());
        this.link = strip(request.link()).isEmpty() ? null : request.link().strip();
        this.notes = request.notes() == null ? "" : request.notes();
        this.rating = request.rating();
        this.totalPages = request.totalPages();
        this.currentPage = Math.min(currentPage, totalPages);
        changeStatus(Objects.requireNonNullElseGet(request.status(), this::defaultStatus),
                request.finishedOn(), today);
    }

    /** A pessoa passou a estar na página informada. Chegar à última termina o livro. */
    public void moveTo(int page, LocalDate today) {
        this.currentPage = page;
        if (page == totalPages) {
            changeStatus(BookStatus.FINISHED, null, today);
        } else if (page > 0 || status == BookStatus.FINISHED) {
            changeStatus(BookStatus.READING, null, today);
        }
    }

    /** De 0 a 100; só é 100 na última página. */
    public int progress() {
        return (int) (currentPage * 100L / totalPages);
    }

    /** Há uma capa nova: troca a versão. */
    public void coverReplaced() {
        this.coverVersion = UUID.randomUUID();
    }

    public void coverRemoved() {
        this.coverVersion = null;
    }

    private BookStatus defaultStatus() {
        if (status != null) {
            return status;
        }
        return currentPage > 0 ? BookStatus.READING : BookStatus.WANT_TO_READ;
    }

    private void changeStatus(BookStatus next, LocalDate informedFinish, LocalDate today) {
        if (next == BookStatus.FINISHED) {
            currentPage = totalPages;
            if (informedFinish != null) {
                finishedOn = informedFinish;
            } else if (finishedOn == null) {
                finishedOn = today;
            }
        } else {
            // Voltar um livro lido para "quero ler" é recomeçar do zero.
            if (status == BookStatus.FINISHED && next == BookStatus.WANT_TO_READ) {
                currentPage = 0;
                startedOn = null;
            }
            finishedOn = null;
        }
        if (next == BookStatus.READING && startedOn == null) {
            startedOn = today;
        }
        status = next;
    }

    private static String strip(String text) {
        return text == null ? "" : text.strip();
    }
}
