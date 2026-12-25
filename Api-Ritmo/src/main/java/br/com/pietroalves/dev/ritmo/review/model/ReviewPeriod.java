package br.com.pietroalves.dev.ritmo.review.model;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;

/**
 * Um período de calendário, com as duas pontas incluídas. Só faz contas de datas.
 *
 * @param start primeiro dia
 * @param end   último dia
 */
public record ReviewPeriod(LocalDate start, LocalDate end) {

    /**
     * A semana ou o mês que contém a data.
     *
     * @param firstDay primeiro dia da semana escolhido no perfil (ignorado no mês)
     */
    public static ReviewPeriod containing(ReviewType type, LocalDate date, DayOfWeek firstDay) {
        if (type == ReviewType.MONTHLY) {
            return new ReviewPeriod(date.withDayOfMonth(1), date.with(TemporalAdjusters.lastDayOfMonth()));
        }
        LocalDate start = date.with(TemporalAdjusters.previousOrSame(firstDay));
        return new ReviewPeriod(start, start.plusDays(6));
    }

    /** O período ainda não acabou: hoje está dentro dele e não é o último dia. */
    public boolean isRunning(LocalDate today) {
        return !today.isBefore(start) && today.isBefore(end);
    }

    /** Os dias que já aconteceram: o fim nunca passa de hoje. */
    public ReviewPeriod until(LocalDate today) {
        return end.isAfter(today) ? new ReviewPeriod(start, today) : this;
    }

    /**
     * O período com que se compara: o mês anterior, ou os mesmos tantos dias antes. Com o período atual em
     * andamento, o anterior conta só até o mesmo dia, para não comparar uma parte com um todo.
     */
    public ReviewPeriod previous(ReviewType type, LocalDate today) {
        LocalDate from = type == ReviewType.MONTHLY
                ? start.minusMonths(1)
                : start.minusDays(ChronoUnit.DAYS.between(start, end) + 1);
        LocalDate to = start.minusDays(1);
        if (isRunning(today)) {
            LocalDate sameDay = from.plusDays(ChronoUnit.DAYS.between(start, today));
            to = sameDay.isBefore(to) ? sameDay : to;
        }
        return new ReviewPeriod(from, to);
    }
}
