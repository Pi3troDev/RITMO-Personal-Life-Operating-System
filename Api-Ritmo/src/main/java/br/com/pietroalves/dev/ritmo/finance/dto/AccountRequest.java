package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.AccountKind;
import br.com.pietroalves.dev.ritmo.finance.model.Money;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Criação e edição de uma conta.
 *
 * @param initialBalanceCents quanto havia antes do primeiro lançamento (nulo vale zero; pode ser negativo)
 * @param archived            some das opções de lançamento; o saldo continua contando
 */
public record AccountRequest(
        @NotBlank @Size(max = 60) String name,
        @NotNull AccountKind kind,
        @JsonDeserialize(using = CentsDeserializer.class) @Min(-Money.MAX_CENTS) @Max(Money.MAX_CENTS)
                Long initialBalanceCents,
        Boolean archived) {}
