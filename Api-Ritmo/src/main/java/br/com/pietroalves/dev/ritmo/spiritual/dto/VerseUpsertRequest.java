package br.com.pietroalves.dev.ritmo.spiritual.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Um versículo digitado pela pessoa. */
public record VerseUpsertRequest(
        @NotBlank @Size(max = 120) String reference,
        @NotBlank @Size(max = 2000) String text,
        @Size(max = 2000) String note) {}
