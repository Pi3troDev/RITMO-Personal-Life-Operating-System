package br.com.pietroalves.dev.ritmo.shortcut.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.shortcut.model.Shortcut;
import java.time.Instant;
import java.util.UUID;

/**
 * Atalho como a API devolve.
 *
 * @param logoUpdatedAt nulo quando não há logo; muda a cada logo novo
 */
public record ShortcutResponse(UUID id, String title, String url, PaletteColor color, Instant logoUpdatedAt) {

    public static ShortcutResponse from(Shortcut s) {
        return new ShortcutResponse(s.getId(), s.getTitle(), s.getUrl(), s.getColor(), s.getLogoUpdatedAt());
    }
}
