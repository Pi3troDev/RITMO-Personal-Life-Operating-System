package br.com.pietroalves.dev.ritmo.reading.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** A página em que a pessoa está agora. */
public record ProgressRequest(@NotNull @Min(0) @Max(20000) Integer page) {}
