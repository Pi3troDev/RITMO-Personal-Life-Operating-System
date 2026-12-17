package br.com.pietroalves.dev.ritmo.reading.repository;

import br.com.pietroalves.dev.ritmo.reading.model.BookCover;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** As capas na tabela {@code book_covers}. */
public interface BookCoverRepository extends JpaRepository<BookCover, UUID>, BookCoverStore {

    @Override
    default void write(UUID bookId, byte[] jpeg) {
        BookCover cover = findById(bookId).orElseGet(() -> new BookCover(bookId));
        cover.replace(jpeg);
        save(cover);
    }

    @Override
    default Optional<byte[]> read(UUID bookId) {
        return findById(bookId).map(BookCover::getData);
    }

    /** Apaga direto no banco, sem carregar os bytes antes. */
    @Override
    @Modifying
    @Query("delete from BookCover c where c.bookId = :bookId")
    void erase(@Param("bookId") UUID bookId);
}
