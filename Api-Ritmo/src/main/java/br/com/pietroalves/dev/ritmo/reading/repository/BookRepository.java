package br.com.pietroalves.dev.ritmo.reading.repository;

import br.com.pietroalves.dev.ritmo.reading.model.Book;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code books}, sempre filtrado pelo dono. */
public interface BookRepository extends JpaRepository<Book, UUID> {

    List<Book> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

    Optional<Book> findByIdAndUserId(UUID id, UUID userId);

    /** Trava o livro até o fim da transação: dois avanços ao mesmo tempo não se atropelam. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Book b where b.id = :id and b.userId = :userId")
    Optional<Book> lock(@Param("id") UUID id, @Param("userId") UUID userId);

    long countByUserId(UUID userId);
}
