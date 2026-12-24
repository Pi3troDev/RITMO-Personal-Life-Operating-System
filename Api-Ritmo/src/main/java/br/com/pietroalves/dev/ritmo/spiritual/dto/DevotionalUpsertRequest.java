package br.com.pietroalves.dev.ritmo.spiritual.dto;

import jakarta.validation.constraints.Size;

/** O devocional do dia; ao menos um dos campos precisa ter texto. */
public record DevotionalUpsertRequest(
        @Size(max = 200) String passage,
        @Size(max = 4000) String message,
        @Size(max = 4000) String application) {}
