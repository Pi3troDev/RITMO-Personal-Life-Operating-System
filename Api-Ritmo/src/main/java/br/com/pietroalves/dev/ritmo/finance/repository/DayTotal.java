package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import java.time.LocalDate;

/** Soma de centavos de um tipo num dia. */
public record DayTotal(LocalDate date, TransactionType type, Long cents) {}
