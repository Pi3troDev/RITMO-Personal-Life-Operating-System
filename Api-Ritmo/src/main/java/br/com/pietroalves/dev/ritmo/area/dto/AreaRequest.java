package br.com.pietroalves.dev.ritmo.area.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Dados para criar ou editar uma área da vida.
 *
 * @param name     nome (único por usuário)
 * @param color    nome de uma cor do design system
 * @param icon     nome de um ícone
 * @param position posição na lista; se ausente, vai para o fim
 */
public record AreaRequest(
        @NotBlank @Size(max = 60) String name,
        @NotBlank @Size(max = 32) @Pattern(regexp = "^[a-z0-9-]+$", message = "use letras minúsculas, números e hífen")
                String color,
        @NotBlank @Size(max = 48) @Pattern(regexp = "^[a-z0-9-]+$", message = "use letras minúsculas, números e hífen")
                String icon,
        @Min(0) Integer position) {}
