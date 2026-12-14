package br.com.pietroalves.dev.ritmo.shortcut.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.common.WebUrl;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Dados de um atalho, para criar ou editar.
 *
 * @param title nome curto
 * @param url   endereço {@code http} ou {@code https}
 * @param color cor; sem informar, jade
 */
public record ShortcutRequest(
        @NotBlank(message = "Dê um nome ao atalho.") @Size(max = 40) String title,
        @NotBlank(message = "Informe o endereço.") @Size(max = 2000) @WebUrl String url,
        PaletteColor color) {

    public PaletteColor colorOrDefault() {
        return color == null ? PaletteColor.JADE : color;
    }
}
