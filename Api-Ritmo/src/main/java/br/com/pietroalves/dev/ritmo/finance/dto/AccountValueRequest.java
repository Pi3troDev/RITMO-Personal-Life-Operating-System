package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.Money;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Quanto um investimento vale hoje, informado pela pessoa. */
public record AccountValueRequest(
        @NotNull @JsonDeserialize(using = CentsDeserializer.class) @Min(0) @Max(Money.MAX_CENTS)
                Long currentValueCents) {}
