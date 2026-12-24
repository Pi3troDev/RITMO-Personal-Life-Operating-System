package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.CategoryKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Criação de uma categoria própria. */
public record CategoryRequest(@NotBlank @Size(max = 60) String name, @NotNull CategoryKind kind) {}
