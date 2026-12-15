package br.com.pietroalves.dev.ritmo.dream.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A foto de um sonho (no máximo uma), já regravada como JPEG pelo servidor. */
@Entity
@Table(name = "dream_images")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DreamImage {

    @Id
    private UUID dreamId;

    private byte[] data;

    public DreamImage(UUID dreamId) {
        this.dreamId = dreamId;
    }

    public void replace(byte[] jpeg) {
        this.data = jpeg.clone();
    }
}
