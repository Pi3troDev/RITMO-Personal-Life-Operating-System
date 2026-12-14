package br.com.pietroalves.dev.ritmo.note.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Dados de um post-it, para criar ou editar.
 *
 * @param content texto
 * @param color   cor; sem informar, âmbar (o amarelo do papel)
 * @param pinned  fixado no começo do mural
 */
public record PostItRequest(
        @NotBlank(message = "Escreva algo no post-it.") @Size(max = 500) String content,
        PaletteColor color,
        Boolean pinned) {

    public PaletteColor colorOrDefault() {
        return color == null ? PaletteColor.AMBER : color;
    }

    public boolean isPinned() {
        return Boolean.TRUE.equals(pinned);
    }
}
