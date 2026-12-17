package br.com.pietroalves.dev.ritmo.reading.dto;

import br.com.pietroalves.dev.ritmo.reading.model.Book;
import br.com.pietroalves.dev.ritmo.reading.model.BookStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Um livro da estante.
 *
 * @param progress        0 a 100, calculado pelo servidor
 * @param pagesPerDay     ritmo recente; nulo se não está sendo lido ou não houve leitura
 * @param estimatedFinish previsão de término nesse ritmo; nulo junto com {@code pagesPerDay}
 * @param coverVersion    muda a cada troca de capa; nulo quando não há capa
 */
public record BookResponse(
        UUID id,
        String title,
        String author,
        String category,
        int totalPages,
        int currentPage,
        int progress,
        BookStatus status,
        String link,
        String notes,
        Integer rating,
        LocalDate startedOn,
        LocalDate finishedOn,
        Integer pagesPerDay,
        LocalDate estimatedFinish,
        boolean hasCover,
        UUID coverVersion,
        Instant createdAt) {

    public static BookResponse from(Book book, Integer pagesPerDay, LocalDate estimatedFinish) {
        return new BookResponse(
                book.getId(),
                book.getTitle(),
                book.getAuthor(),
                book.getCategory(),
                book.getTotalPages(),
                book.getCurrentPage(),
                book.progress(),
                book.getStatus(),
                book.getLink(),
                book.getNotes(),
                book.getRating(),
                book.getStartedOn(),
                book.getFinishedOn(),
                pagesPerDay,
                estimatedFinish,
                book.getCoverVersion() != null,
                book.getCoverVersion(),
                book.getCreatedAt());
    }
}
