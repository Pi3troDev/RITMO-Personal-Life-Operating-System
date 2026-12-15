package br.com.pietroalves.dev.ritmo.dream.repository;

import java.util.Optional;
import java.util.UUID;

/**
 * Onde as fotos dos sonhos são guardadas. Hoje é o banco ({@link DreamImageRepository}); para passar
 * a usar S3, basta outra implementação desta interface. Quem chama já conferiu que o sonho é do usuário.
 */
public interface DreamImageStore {

    /** Grava ou substitui a foto do sonho. */
    void write(UUID dreamId, byte[] jpeg);

    Optional<byte[]> read(UUID dreamId);

    /** Apaga a foto; não faz nada se não houver. */
    void erase(UUID dreamId);
}
