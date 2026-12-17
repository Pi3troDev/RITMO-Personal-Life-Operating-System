package br.com.pietroalves.dev.ritmo.reading.service;

import br.com.pietroalves.dev.ritmo.common.image.PhotoProcessor;
import br.com.pietroalves.dev.ritmo.reading.dto.BookResponse;
import java.util.UUID;
import org.springframework.core.io.InputStreamSource;
import org.springframework.stereotype.Service;

/**
 * O envio de uma capa. Fica fora de {@link BookService} porque tratar a imagem demora: assim nenhuma
 * transação (nem conexão com o banco) fica presa enquanto isso.
 */
@Service
public class BookCoverService {

    /** Uma capa aparece pequena na tela: não precisa do tamanho de uma foto. */
    private static final int MAX_SIDE = 900;

    private final BookService books;
    private final PhotoProcessor processor;

    public BookCoverService(BookService books, PhotoProcessor processor) {
        this.books = books;
        this.processor = processor;
    }

    public BookResponse upload(UUID userId, UUID bookId, InputStreamSource file) {
        books.requireOwned(userId, bookId); // antes de gastar memória com o arquivo de quem não pode
        return books.storeCover(userId, bookId, processor.process(file, MAX_SIDE));
    }
}
