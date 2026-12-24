package br.com.pietroalves.dev.ritmo.finance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Renomeia uma categoria. */
public record CategoryRenameRequest(@NotBlank @Size(max = 60) String name) {}
