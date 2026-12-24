package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import java.util.UUID;

/**
 * Soma de centavos agrupada no banco.
 *
 * @param key  a conta ou a categoria do grupo (nulo = sem categoria)
 * @param type o tipo dos lançamentos somados
 */
public record TypeTotal(UUID key, TransactionType type, Long cents) {}
