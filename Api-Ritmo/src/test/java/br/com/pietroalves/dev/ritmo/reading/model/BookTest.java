package br.com.pietroalves.dev.ritmo.reading.model;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.reading.dto.BookRequest;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class BookTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);

    private static BookRequest request(int totalPages, BookStatus status) {
        return new BookRequest("Arquitetura Limpa", null, null, totalPages, null, status, null, null, null, null);
    }

    private static Book book(int currentPage, BookStatus status) {
        Book book = new Book(UUID.randomUUID(), currentPage);
        book.change(request(200, status), TODAY);
        return book;
    }

    @Test
    void newBookFollowsThePageWhenNoStatusIsGiven() {
        assertThat(book(0, null).getStatus()).isEqualTo(BookStatus.WANT_TO_READ);
        assertThat(book(30, null).getStatus()).isEqualTo(BookStatus.READING);
        assertThat(book(30, null).getStartedOn()).isEqualTo(TODAY);
    }

    @Test
    void reachingTheLastPageFinishesAndGoingBackReopens() {
        Book book = book(0, null);

        book.moveTo(200, TODAY);
        assertThat(book.getStatus()).isEqualTo(BookStatus.FINISHED);
        assertThat(book.getFinishedOn()).isEqualTo(TODAY);
        assertThat(book.progress()).isEqualTo(100);

        book.moveTo(199, TODAY);
        assertThat(book.getStatus()).isEqualTo(BookStatus.READING);
        assertThat(book.getFinishedOn()).isNull();
        assertThat(book.progress()).isEqualTo(99);
    }

    @Test
    void readingAgainStartsOver() {
        Book book = book(0, BookStatus.FINISHED);
        assertThat(book.getCurrentPage()).isEqualTo(200);

        book.change(request(200, BookStatus.WANT_TO_READ), TODAY);

        assertThat(book.getCurrentPage()).isZero();
        assertThat(book.getStartedOn()).isNull();
        assertThat(book.getFinishedOn()).isNull();
    }

    @Test
    void fewerPagesNeverLeaveTheBookmarkBeyondTheEnd() {
        Book book = book(150, null);

        book.change(request(100, null), TODAY);

        assertThat(book.getCurrentPage()).isEqualTo(100);
    }
}
