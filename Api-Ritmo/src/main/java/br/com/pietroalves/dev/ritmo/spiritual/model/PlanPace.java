package br.com.pietroalves.dev.ritmo.spiritual.model;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * A conta da meta: quantos capítulos por dia ainda faltam para terminar na data.
 *
 * @param daysLeft       dias até a data, contando hoje; 0 se ela já passou
 * @param chaptersPerDay nulo se não falta nada ou a data passou
 */
public record PlanPace(int daysLeft, Integer chaptersPerDay) {

    public static PlanPace of(int totalChapters, int readChapters, LocalDate targetDate, LocalDate today) {
        int daysLeft = (int) Math.max(0, ChronoUnit.DAYS.between(today, targetDate) + 1);
        int remaining = totalChapters - readChapters;
        Integer perDay = daysLeft == 0 || remaining <= 0 ? null : Math.ceilDiv(remaining, daysLeft);
        return new PlanPace(daysLeft, perDay);
    }
}
