package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.Money;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Criação e edição de uma meta.
 *
 * @param accountId  reserva ou investimento cujo saldo é o guardado; nulo para informar à mão
 * @param savedCents guardado informado à mão (ignorado quando há conta)
 */
public record FinanceGoalRequest(
        @NotBlank @Size(max = 80) String name,
        @NotNull @JsonDeserialize(using = CentsDeserializer.class) @Min(1) @Max(Money.MAX_CENTS)
                Long targetCents,
        LocalDate targetDate,
        UUID accountId,
        @JsonDeserialize(using = CentsDeserializer.class) @Min(0) @Max(Money.MAX_CENTS) Long savedCents) {}
