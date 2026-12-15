package br.com.pietroalves.dev.ritmo.devspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Criação de um quadro.
 *
 * @param document nulo cria o quadro em branco
 */
public record CreateBoardRequest(@NotBlank @Size(max = 120) @StorableText String name, BoardDocument document) {}
