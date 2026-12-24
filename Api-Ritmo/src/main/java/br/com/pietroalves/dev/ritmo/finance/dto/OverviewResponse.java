package br.com.pietroalves.dev.ritmo.finance.dto;

import java.util.List;
import java.util.UUID;

/**
 * A visão geral de um mês. Os saldos ({@code total}, {@code available}, {@code reserved},
 * {@code invested}) são os de hoje; o resto é do mês pedido.
 *
 * @param openingBalanceCents saldo (sem valorização de investimento) antes do primeiro dia do mês
 * @param monthly             seis meses terminando no pedido, do mais antigo ao mais novo
 */
public record OverviewResponse(
        String month,
        long totalCents,
        long availableCents,
        long reservedCents,
        long investedCents,
        long openingBalanceCents,
        long incomeCents,
        long expenseCents,
        List<CategoryAmount> expensesByCategory,
        List<MonthFlow> monthly,
        List<BudgetResponse> budgets) {

    /** Quanto saiu em uma categoria ({@code categoryId} nulo = sem categoria). */
    public record CategoryAmount(UUID categoryId, String name, long amountCents) {}

    /** Entradas e saídas de um mês. */
    public record MonthFlow(String month, long incomeCents, long expenseCents) {}
}
