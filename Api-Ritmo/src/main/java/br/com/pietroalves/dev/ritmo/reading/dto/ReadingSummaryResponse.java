package br.com.pietroalves.dev.ritmo.reading.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Os números do topo da tela.
 *
 * @param pagesLast7       contando hoje
 * @param streakDays       dias seguidos com leitura
 * @param finishedThisYear livros terminados no ano corrente
 * @param days             os últimos 14 dias, do mais antigo para hoje, inclusive os sem leitura
 */
public record ReadingSummaryResponse(
        int pagesToday, int pagesLast7, int streakDays, int finishedThisYear, List<Day> days) {

    /** Um dia e quantas páginas foram lidas nele. */
    public record Day(LocalDate date, int pages) {}
}
