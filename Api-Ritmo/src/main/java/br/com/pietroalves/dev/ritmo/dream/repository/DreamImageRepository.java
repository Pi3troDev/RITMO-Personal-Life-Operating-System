package br.com.pietroalves.dev.ritmo.dream.repository;

import br.com.pietroalves.dev.ritmo.dream.model.DreamImage;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** As fotos na tabela {@code dream_images}. */
public interface DreamImageRepository extends JpaRepository<DreamImage, UUID>, DreamImageStore {

    @Override
    default void write(UUID dreamId, byte[] jpeg) {
        DreamImage image = findById(dreamId).orElseGet(() -> new DreamImage(dreamId));
        image.replace(jpeg);
        save(image);
    }

    @Override
    default Optional<byte[]> read(UUID dreamId) {
        return findById(dreamId).map(DreamImage::getData);
    }

    /** Apaga direto no banco, sem carregar os bytes antes. */
    @Override
    @Modifying
    @Query("delete from DreamImage i where i.dreamId = :dreamId")
    void erase(@Param("dreamId") UUID dreamId);
}
