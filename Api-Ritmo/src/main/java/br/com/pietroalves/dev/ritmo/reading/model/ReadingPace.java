package br.com.pietroalves.dev.ritmo.reading.model;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.Set;

/** As contas sobre o histórico de leitura: ritmo, previsão de término e dias seguidos. */
public final class ReadingPace {

    /** Quantos dias, contando hoje, entram no cálculo do ritmo. */
    public static final int WINDOW_DAYS = 14;

    private ReadingPace() {}

    /**
     * Média de páginas por dia de calendário, do primeiro dia lido na janela até hoje; 0 se não houve
     * leitura.
     *
     * @param recent registros de um livro dentro da janela
     */
    public static double pagesPerDay(Collection<ReadingLog> recent, LocalDate today) {
        if (recent.isEmpty()) {
            return 0;
        }
        LocalDate first = today;
        int pages = 0;
        for (ReadingLog log : recent) {
            pages += log.pages();
            if (log.getReadOn().isBefore(first)) {
                first = log.getReadOn();
            }
        }
        return (double) pages / (ChronoUnit.DAYS.between(first, today) + 1);
    }

    /** O dia em que as páginas que faltam acabam nesse ritmo. */
    public static LocalDate finishDate(int pagesLeft, double pagesPerDay, LocalDate today) {
        return today.plusDays((long) Math.ceil(pagesLeft / pagesPerDay));
    }

    /** Dias seguidos com leitura até hoje; um dia de hoje ainda sem leitura não quebra a sequência. */
    public static int streak(Set<LocalDate> readDays, LocalDate today) {
        LocalDate day = readDays.contains(today) ? today : today.minusDays(1);
        int count = 0;
        while (readDays.contains(day)) {
            count++;
            day = day.minusDays(1);
        }
        return count;
    }
}
