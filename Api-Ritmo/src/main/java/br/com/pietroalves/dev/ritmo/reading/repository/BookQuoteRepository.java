package br.com.pietroalves.dev.ritmo.reading.repository;

import br.com.pietroalves.dev.ritmo.reading.model.BookQuote;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code book_quotes}. */
public interface BookQuoteRepository extends JpaRepository<BookQuote, UUID> {

    List<BookQuote> findByBookIdOrderByCreatedAtDescIdDesc(UUID bookId);

    Optional<BookQuote> findByIdAndBookId(UUID id, UUID bookId);

    long countByBookId(UUID bookId);
}
