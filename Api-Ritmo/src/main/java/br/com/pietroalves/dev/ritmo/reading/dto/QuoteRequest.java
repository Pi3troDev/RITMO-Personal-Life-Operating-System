package br.com.pietroalves.dev.ritmo.reading.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Um trecho para guardar. */
public record QuoteRequest(
        @NotBlank @Size(max = 2000) String text,
        @Min(1) @Max(20000) Integer page,
        @Size(max = 2000) String comment) {}
