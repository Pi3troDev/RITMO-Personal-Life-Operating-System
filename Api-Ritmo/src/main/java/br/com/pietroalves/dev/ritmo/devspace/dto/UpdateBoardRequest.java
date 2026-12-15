package br.com.pietroalves.dev.ritmo.devspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Gravação de um quadro inteiro.
 *
 * @param version a versão que a tela abriu; se outra aba salvou antes, a gravação é recusada
 */
public record UpdateBoardRequest(
        @NotBlank @Size(max = 120) @StorableText String name,
        @NotNull BoardDocument document,
        @NotNull Long version) {}
