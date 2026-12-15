package br.com.pietroalves.dev.ritmo.english.model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

/**
 * O algoritmo de revisão espaçada. É idêntico ao {@code scheduleCard} do front (TypeScript): quem mexer
 * aqui precisa mexer lá, e os testes dos dois lados usam os mesmos casos.
 *
 * <p>As contas usam {@link BigDecimal}, sem erro de ponto flutuante: a facilidade tem 2 casas e todo
 * arredondamento é "meio para cima".
 */
public final class CardScheduler {

    /** O cartão novo nasce com esta facilidade. */
    public static final BigDecimal INITIAL_EASE = new BigDecimal("2.50");

    /**
     * Teto do intervalo (100 anos). O contrato não fala em teto; sem ele, quem apertasse "fácil" sem parar
     * estouraria o inteiro e a data do banco. Na prática nunca é atingido.
     */
    public static final int MAX_INTERVAL_DAYS = 36500;

    private static final BigDecimal MIN_EASE = new BigDecimal("1.30");
    private static final BigDecimal MAX_EASE = new BigDecimal("3.00");
    private static final BigDecimal HARD_EASE_STEP = new BigDecimal("0.15");
    private static final BigDecimal AGAIN_EASE_STEP = new BigDecimal("0.20");
    private static final BigDecimal EASY_EASE_STEP = new BigDecimal("0.15");
    private static final BigDecimal HARD_FACTOR = new BigDecimal("1.2");
    private static final BigDecimal EASY_BONUS = new BigDecimal("1.3");

    private CardScheduler() {}

    /** O estado de um cartão que acabou de ser criado: novo e para revisar no próprio dia. */
    public static CardState initial(LocalDate today) {
        return new CardState(INITIAL_EASE, 0, 0, 0, today);
    }

    /**
     * Calcula o estado depois de uma revisão.
     *
     * @param card  o estado antes da revisão
     * @param grade como o usuário avaliou
     * @param date  o dia da revisão
     */
    public static CardState schedule(CardState card, ReviewGrade grade, LocalDate date) {
        BigDecimal ease = card.ease();
        int interval = card.intervalDays();
        int reps = card.reps();
        int lapses = card.lapses();
        switch (grade) {
            case AGAIN -> {
                // Errou: volta hoje, do zero.
                return new CardState(lower(ease, AGAIN_EASE_STEP), 0, 0, lapses + 1, date);
            }
            case HARD -> {
                interval = Math.max(1, round(BigDecimal.valueOf(Math.max(interval, 1)).multiply(HARD_FACTOR)));
                ease = lower(ease, HARD_EASE_STEP);
            }
            case GOOD -> interval = reps == 0
                    ? 1
                    : reps == 1 ? 3 : round(BigDecimal.valueOf(interval).multiply(ease));
            case EASY -> {
                interval = reps == 0
                        ? 3
                        : reps == 1 ? 6 : round(BigDecimal.valueOf(interval).multiply(ease).multiply(EASY_BONUS));
                ease = ease.add(EASY_EASE_STEP).min(MAX_EASE);
            }
            default -> throw new IllegalArgumentException("Avaliação desconhecida: " + grade);
        }
        interval = Math.min(interval, MAX_INTERVAL_DAYS);
        return new CardState(
                ease.setScale(2, RoundingMode.HALF_UP), interval, reps + 1, lapses, date.plusDays(interval));
    }

    /** Diminui a facilidade, sem passar do mínimo. */
    private static BigDecimal lower(BigDecimal ease, BigDecimal step) {
        return ease.subtract(step).max(MIN_EASE).setScale(2, RoundingMode.HALF_UP);
    }

    /** Arredonda meio para cima. */
    private static int round(BigDecimal value) {
        return value.setScale(0, RoundingMode.HALF_UP).intValueExact();
    }
}
