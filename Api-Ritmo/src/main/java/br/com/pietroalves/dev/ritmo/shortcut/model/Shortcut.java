package br.com.pietroalves.dev.ritmo.shortcut.model;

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

/** Um link que o usuário quer ter à mão no Meu Dia. */
@Entity
@Table(name = "shortcuts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Shortcut {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String title;

    private String url;

    private PaletteColor color;

    /** Quando o logo atual foi enviado; nulo quando não há logo. */
    private Instant logoUpdatedAt;

    @CreationTimestamp
    private Instant createdAt;

    public Shortcut(UUID userId, String title, String url, PaletteColor color) {
        this.userId = userId;
        change(title, url, color);
    }

    public void change(String newTitle, String newUrl, PaletteColor newColor) {
        this.title = newTitle;
        this.url = newUrl;
        this.color = newColor;
    }

    public void logoChanged(Instant when) {
        this.logoUpdatedAt = when;
    }
}
