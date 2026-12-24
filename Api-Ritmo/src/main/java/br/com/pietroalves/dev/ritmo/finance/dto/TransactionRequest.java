package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.Money;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Criação e edição de um lançamento.
 *
 * @param categoryId  só em entrada e saída; nulo = sem categoria
 * @param accountId   a conta do lançamento (na transferência, a de origem)
 * @param toAccountId só na transferência
 */
public record TransactionRequest(
        @NotNull TransactionType type,
        @NotBlank @Size(max = 120) String description,
        @NotNull @JsonDeserialize(using = CentsDeserializer.class) @Min(1) @Max(Money.MAX_CENTS)
                Long amountCents,
        @NotNull LocalDate date,
        UUID categoryId,
        @NotNull UUID accountId,
        UUID toAccountId,
        @Size(max = 500) String note) {}
