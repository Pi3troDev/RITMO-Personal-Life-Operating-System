package br.com.pietroalves.dev.ritmo.note;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import java.util.UUID;

/** Post-it como a API devolve. */
public record PostItResponse(UUID id, String content, PaletteColor color, boolean pinned) {

    static PostItResponse from(PostIt p) {
        return new PostItResponse(p.getId(), p.getContent(), p.getColor(), p.isPinned());
    }
}
