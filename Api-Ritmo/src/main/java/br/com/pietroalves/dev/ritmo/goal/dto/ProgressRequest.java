package br.com.pietroalves.dev.ritmo.goal.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/** Onde se está agora: o número atual, ou a porcentagem quando ela é informada à mão. */
public record ProgressRequest(@NotNull @DecimalMin("0") @DecimalMax("999999999999") BigDecimal value) {}
