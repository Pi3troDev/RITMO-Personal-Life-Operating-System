package br.com.pietroalves.dev.ritmo.study.model;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.Set;

/** As contas de calendário dos estudos: datas aceitas, semana e sequência de dias. */
public final class StudyCalendar {

    private static final LocalDate OLDEST_DAY = LocalDate.of(2000, 1, 1);

    private static final LocalDate LATEST_DAY = LocalDate.of(2100, 12, 31);

    private StudyCalendar() {}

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
     * Dias seguidos com estudo, terminando em {@code date}. Se {@code date} ainda não tem sessão, a
     * contagem termina no dia anterior: o dia ainda não acabou.
     */
    public static int streak(Set<LocalDate> studied, LocalDate date) {
        LocalDate day = studied.contains(date) ? date : date.minusDays(1);
        int days = 0;
        while (studied.contains(day)) {
            days++;
            day = day.minusDays(1);
        }
        return days;
    }
}
