package br.com.pietroalves.dev.ritmo.shortcut.model;

import br.com.pietroalves.dev.ritmo.common.LogoImage;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O logo de um atalho (no máximo um), guardado no próprio banco. */
@Entity
@Table(name = "shortcut_logos")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ShortcutLogo {

    @Id
    private UUID shortcutId;

    private String contentType;

    private byte[] data;

    public ShortcutLogo(UUID shortcutId) {
        this.shortcutId = shortcutId;
    }

    public void replace(LogoImage image) {
        this.contentType = image.contentType();
        this.data = image.data();
    }
}
