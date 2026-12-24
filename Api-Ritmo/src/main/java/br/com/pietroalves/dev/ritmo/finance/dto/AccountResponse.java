package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.AccountKind;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Uma conta com o saldo calculado.
 *
 * @param balanceCents      saldo inicial mais tudo o que entrou e saiu (em investimento: o aplicado)
 * @param currentValueCents em investimento, o valor atual; nas outras contas, o próprio saldo
 * @param valuedOn          quando o valor do investimento foi informado, se foi
 */
public record AccountResponse(
        UUID id,
        String name,
        AccountKind kind,
        boolean isReserved,
        long initialBalanceCents,
        long balanceCents,
        long currentValueCents,
        LocalDate valuedOn,
        boolean archived) {}
