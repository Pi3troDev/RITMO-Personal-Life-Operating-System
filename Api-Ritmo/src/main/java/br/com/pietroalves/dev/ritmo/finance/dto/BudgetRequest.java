package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.Money;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Cria ou troca o planejado de uma categoria num mês.
 *
 * @param month {@code AAAA-MM}
 */
public record BudgetRequest(
        @NotNull UUID categoryId,
        @NotNull String month,
        @NotNull @JsonDeserialize(using = CentsDeserializer.class) @Min(0) @Max(Money.MAX_CENTS)
                Long limitCents) {}
