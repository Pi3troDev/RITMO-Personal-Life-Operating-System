package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.Money;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Criação e edição de uma conta fixa.
 *
 * @param type       entrada ou saída (transferência não se repete por aqui)
 * @param dayOfMonth vencimento; em mês curto, o último dia
 * @param active     nulo vale {@code true}
 */
public record RecurrenceRequest(
        @NotNull TransactionType type,
        @NotBlank @Size(max = 120) String description,
        @NotNull @JsonDeserialize(using = CentsDeserializer.class) @Min(1) @Max(Money.MAX_CENTS)
                Long amountCents,
        UUID categoryId,
        @NotNull UUID accountId,
        @NotNull @Min(1) @Max(31) Integer dayOfMonth,
        Boolean active) {}
