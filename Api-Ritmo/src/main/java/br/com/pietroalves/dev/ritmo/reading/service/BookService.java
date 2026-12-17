package br.com.pietroalves.dev.ritmo.reading.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.reading.dto.BookRequest;
import br.com.pietroalves.dev.ritmo.reading.dto.BookResponse;
import br.com.pietroalves.dev.ritmo.reading.dto.ReadingLogResponse;
import br.com.pietroalves.dev.ritmo.reading.model.Book;
import br.com.pietroalves.dev.ritmo.reading.model.BookStatus;
import br.com.pietroalves.dev.ritmo.reading.model.ReadingLog;
import br.com.pietroalves.dev.ritmo.reading.model.ReadingPace;
import br.com.pietroalves.dev.ritmo.reading.repository.BookCoverStore;
import br.com.pietroalves.dev.ritmo.reading.repository.BookRepository;
import br.com.pietroalves.dev.ritmo.reading.repository.ReadingLogRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A estante e o avanço da leitura. Tudo é filtrado pelo id do dono: o que é de outra pessoa é
 * tratado como inexistente, inclusive a capa e o histórico.
 */
@Service
public class BookService {

    static final int MAX_PER_USER = 300;

    private final BookRepository books;
    private final ReadingLogRepository logs;
    private final BookCoverStore covers;
    private final UserZone zones;
    private final Clock clock;

    public BookService(
            BookRepository books,
            ReadingLogRepository logs,
            BookCoverStore covers,
            UserZone zones,
            Clock clock) {
        this.books = books;
        this.logs = logs;
        this.covers = covers;
        this.zones = zones;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<BookResponse> list(UUID userId) {
        return respond(userId, books.findByUserIdOrderByCreatedAtDescIdDesc(userId));
    }

    @Transactional
    public BookResponse create(UUID userId, BookRequest request) {
        if (books.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " livros. Exclua um para adicionar outro.");
        }
        LocalDate today = today(userId);
        validate(request, today);
        int currentPage = request.currentPage() == null ? 0 : request.currentPage();
        requireWithin(currentPage, request.totalPages());
        Book book = new Book(userId, currentPage);
        book.change(request, today);
        return respond(userId, books.saveAndFlush(book));
    }

    @Transactional
    public BookResponse update(UUID userId, UUID bookId, BookRequest request) {
        Book book = lock(userId, bookId);
        LocalDate today = today(userId);
        validate(request, today);
        book.change(request, today);
        return respond(userId, book);
    }

    /**
     * Avança (ou corrige) a página e registra o que foi lido hoje. Há um registro por dia: corrigir a
     * página no mesmo dia acerta o registro, e voltar para antes de onde o dia começou o apaga.
     */
    @Transactional
    public BookResponse progress(UUID userId, UUID bookId, int page) {
        Book book = lock(userId, bookId);
        requireWithin(page, book.getTotalPages());
        LocalDate today = today(userId);
        int previous = book.getCurrentPage();
        book.moveTo(page, today);
        logs.findByBookIdAndReadOn(bookId, today).ifPresentOrElse(
                log -> {
                    if (page > log.getStartPage()) {
                        log.stoppedAt(page);
                    } else {
                        logs.delete(log);
                    }
                },
                () -> {
                    if (page > previous) {
                        logs.save(new ReadingLog(userId, bookId, today, previous, page));
                    }
                });
        logs.flush();
        return respond(userId, book);
    }

    @Transactional
    public void delete(UUID userId, UUID bookId) {
        Book book = require(userId, bookId);
        covers.erase(bookId);
        books.delete(book);
    }

    @Transactional(readOnly = true)
    public List<ReadingLogResponse> history(UUID userId, UUID bookId) {
        require(userId, bookId);
        return logs.findByBookIdOrderByReadOnDesc(bookId).stream()
                .map(ReadingLogResponse::from)
                .toList();
    }

    /** Apaga um registro do histórico (um engano); a página do livro não muda. */
    @Transactional
    public void deleteLog(UUID userId, UUID bookId, UUID logId) {
        require(userId, bookId);
        ReadingLog log = logs.findByIdAndBookId(logId, bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Registro não encontrado."));
        logs.delete(log);
    }

    /** Falha com 404 se o livro não existir ou não for do usuário. */
    @Transactional(readOnly = true)
    public void requireOwned(UUID userId, UUID bookId) {
        require(userId, bookId);
    }

    /** Guarda uma capa que já foi tratada pelo servidor. */
    @Transactional
    public BookResponse storeCover(UUID userId, UUID bookId, byte[] jpeg) {
        Book book = lock(userId, bookId);
        covers.write(bookId, jpeg);
        book.coverReplaced();
        return respond(userId, book);
    }

    @Transactional(readOnly = true)
    public byte[] cover(UUID userId, UUID bookId) {
        require(userId, bookId);
        return covers.read(bookId).orElseThrow(() -> new ResourceNotFoundException("Este livro não tem capa."));
    }

    @Transactional
    public void deleteCover(UUID userId, UUID bookId) {
        Book book = lock(userId, bookId);
        book.coverRemoved();
        covers.erase(bookId);
    }

    private Book require(UUID userId, UUID bookId) {
        return books.findByIdAndUserId(bookId, userId).orElseThrow(BookService::notFound);
    }

    private Book lock(UUID userId, UUID bookId) {
        return books.lock(bookId, userId).orElseThrow(BookService::notFound);
    }

    private static ResourceNotFoundException notFound() {
        return new ResourceNotFoundException("Livro não encontrado.");
    }

    private LocalDate today(UUID userId) {
        return LocalDate.now(clock.withZone(zones.of(userId)));
    }

    private static void requireWithin(int page, int totalPages) {
        if (page > totalPages) {
            throw new InvalidRequestException("O livro tem " + totalPages + " páginas.");
        }
    }

    private static void validate(BookRequest request, LocalDate today) {
        LocalDate finished = request.finishedOn();
        if (finished != null && (finished.getYear() < 1900 || finished.isAfter(today))) {
            throw new InvalidRequestException("A data de término não pode ser no futuro.");
        }
    }

    private BookResponse respond(UUID userId, Book book) {
        return respond(userId, List.of(book)).getFirst();
    }

    private List<BookResponse> respond(UUID userId, List<Book> list) {
        LocalDate today = today(userId);
        Map<UUID, List<ReadingLog>> recent = logs
                .findByUserIdAndReadOnGreaterThanEqual(userId, today.minusDays(ReadingPace.WINDOW_DAYS - 1L))
                .stream()
                .collect(Collectors.groupingBy(ReadingLog::getBookId));
        return list.stream()
                .map(book -> withPace(book, recent.getOrDefault(book.getId(), List.of()), today))
                .toList();
    }

    private static BookResponse withPace(Book book, List<ReadingLog> recent, LocalDate today) {
        double pace = book.getStatus() == BookStatus.READING ? ReadingPace.pagesPerDay(recent, today) : 0;
        if (pace <= 0) {
            return BookResponse.from(book, null, null);
        }
        int pagesLeft = book.getTotalPages() - book.getCurrentPage();
        return BookResponse.from(
                book, (int) Math.max(1, Math.round(pace)), ReadingPace.finishDate(pagesLeft, pace, today));
    }
}
