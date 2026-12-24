package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.BiblePlanScope;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** O que ler e até quando. */
public record BiblePlanUpsertRequest(@NotNull BiblePlanScope scope, @NotNull LocalDate targetDate) {}
