package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.Set;

/** As contas de calendário do Centro de Inglês: datas aceitas, semana e sequência de dias. */
public final class EnglishCalendar {

    private static final LocalDate OLDEST_DAY = LocalDate.of(2000, 1, 1);

    private static final LocalDate LATEST_DAY = LocalDate.of(2100, 12, 31);

    private EnglishCalendar() {}

    /**
     * Recusa datas absurdas (como o ano 999999999), que estourariam as contas ou o banco.
     *
     * @return a própria data
     */
    public static LocalDate requireReasonable(LocalDate date) {
        if (date.isBefore(OLDEST_DAY) || date.isAfter(LATEST_DAY)) {
            throw new InvalidRequestException("Data inválida: use uma data entre 2000 e 2100.");
        }
        return date;
    }

    /** A segunda-feira da semana da data. */
    public static LocalDate weekStart(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /**
     * Dias seguidos com revisão ou prática, terminando em {@code date}. Se {@code date} ainda não tem
     * nada, a contagem termina no dia anterior: o dia ainda não acabou.
     */
    public static int streak(Set<LocalDate> active, LocalDate date) {
        LocalDate day = active.contains(date) ? date : date.minusDays(1);
        int days = 0;
        while (active.contains(day)) {
            days++;
            day = day.minusDays(1);
        }
        return days;
    }

    /**
     * Confere um período de consulta: datas razoáveis, fim não antes do início e no máximo
     * {@code maxDays} dias contando os dois extremos.
     */
    public static void requirePeriod(LocalDate from, LocalDate to, int maxDays) {
        requireReasonable(from);
        requireReasonable(to);
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) >= maxDays) {
            throw new InvalidRequestException("Período inválido: use de 1 a " + maxDays + " dias.");
        }
    }
}
