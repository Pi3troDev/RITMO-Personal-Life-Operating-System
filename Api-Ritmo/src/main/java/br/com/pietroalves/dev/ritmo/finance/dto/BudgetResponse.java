package br.com.pietroalves.dev.ritmo.finance.dto;

import java.util.UUID;

/** Planejado x realizado de uma categoria no mês. */
public record BudgetResponse(UUID categoryId, String month, long limitCents, long spentCents) {}
