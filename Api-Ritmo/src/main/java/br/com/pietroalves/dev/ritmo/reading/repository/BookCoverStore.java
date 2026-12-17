package br.com.pietroalves.dev.ritmo.reading.repository;

import java.util.Optional;
import java.util.UUID;

/**
 * Onde as capas são guardadas. Hoje é o banco ({@link BookCoverRepository}); para passar a usar S3,
 * basta outra implementação desta interface. Quem chama já conferiu que o livro é do usuário.
 */
public interface BookCoverStore {

    /** Grava ou substitui a capa do livro. */
    void write(UUID bookId, byte[] jpeg);

    Optional<byte[]> read(UUID bookId);

    /** Apaga a capa; não faz nada se não houver. */
    void erase(UUID bookId);
}
