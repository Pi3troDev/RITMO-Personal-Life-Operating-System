package br.com.pietroalves.dev.ritmo.reading.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.reading.dto.QuoteRequest;
import br.com.pietroalves.dev.ritmo.reading.dto.QuoteResponse;
import br.com.pietroalves.dev.ritmo.reading.model.BookQuote;
import br.com.pietroalves.dev.ritmo.reading.repository.BookQuoteRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As citações de um livro; o dono é conferido pelo {@link BookService}. */
@Service
public class BookQuoteService {

    static final int MAX_PER_BOOK = 200;

    private final BookQuoteRepository quotes;
    private final BookService books;

    public BookQuoteService(BookQuoteRepository quotes, BookService books) {
        this.quotes = quotes;
        this.books = books;
    }

    @Transactional(readOnly = true)
    public List<QuoteResponse> list(UUID userId, UUID bookId) {
        books.requireOwned(userId, bookId);
        return quotes.findByBookIdOrderByCreatedAtDescIdDesc(bookId).stream()
                .map(QuoteResponse::from)
                .toList();
    }

    @Transactional
    public QuoteResponse create(UUID userId, UUID bookId, QuoteRequest request) {
        books.requireOwned(userId, bookId);
        if (quotes.countByBookId(bookId) >= MAX_PER_BOOK) {
            throw new ConflictException("Limite de " + MAX_PER_BOOK + " citações neste livro.");
        }
        String comment = request.comment() == null ? "" : request.comment().strip();
        BookQuote quote = new BookQuote(bookId, request.text().strip(), request.page(), comment);
        return QuoteResponse.from(quotes.saveAndFlush(quote));
    }

    @Transactional
    public void delete(UUID userId, UUID bookId, UUID quoteId) {
        books.requireOwned(userId, bookId);
        BookQuote quote = quotes.findByIdAndBookId(quoteId, bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Citação não encontrada."));
        quotes.delete(quote);
    }
}
