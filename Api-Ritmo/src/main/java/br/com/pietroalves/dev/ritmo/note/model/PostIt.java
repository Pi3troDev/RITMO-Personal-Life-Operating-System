package br.com.pietroalves.dev.ritmo.note.model;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Um recado curto colado no Meu Dia. */
@Entity
@Table(name = "post_its")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PostIt {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String content;

    private PaletteColor color;

    private boolean pinned;

    @CreationTimestamp
    private Instant createdAt;

    public PostIt(UUID userId, String content, PaletteColor color, boolean pinned) {
        this.userId = userId;
        change(content, color, pinned);
    }

    public void change(String newContent, PaletteColor newColor, boolean newPinned) {
        this.content = newContent;
        this.color = newColor;
        this.pinned = newPinned;
    }
}
