package br.com.pietroalves.dev.ritmo.english.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/**
 * O algoritmo de revisão espaçada. Os mesmos casos existem no teste do {@code scheduleCard} do front: se
 * um lado mudar, o outro precisa mudar junto.
 */
class CardSchedulerTest {

    private static final LocalDate DAY = LocalDate.parse("2026-12-15");
    private static final ReviewGrade AGAIN = ReviewGrade.AGAIN;
    private static final ReviewGrade HARD = ReviewGrade.HARD;
    private static final ReviewGrade GOOD = ReviewGrade.GOOD;
    private static final ReviewGrade EASY = ReviewGrade.EASY;

    private static CardState state(String ease, int interval, int reps, int lapses) {
        return new CardState(new BigDecimal(ease), interval, reps, lapses, DAY.minusDays(3));
    }

    @Test
    void aNewCardStartsDueTodayWithTheDefaultEase() {
        CardState card = CardScheduler.initial(DAY);

        assertThat(card).isEqualTo(new CardState(new BigDecimal("2.50"), 0, 0, 0, DAY));
    }

    /**
     * Cada linha: facilidade, intervalo, acertos e erros de antes; a nota; e o que se espera depois
     * (facilidade, intervalo, acertos, erros).
     */
    @ParameterizedTest(name = "[{index}] ease {0}, intervalo {1}, reps {2}, {4} => ease {5}, intervalo {6}, reps {7}")
    @CsvSource({
            // again: zera acertos, soma um erro, volta hoje, ease cai 0,20 (mínimo 1,30)
            "2.50, 0,  0, 0, again, 2.30, 0, 0, 1",
            "2.50, 40, 5, 1, again, 2.30, 0, 0, 2",
            "1.40, 10, 3, 0, again, 1.30, 0, 0, 1",
            "1.30, 10, 3, 0, again, 1.30, 0, 0, 1",
            // hard: intervalo x1,2 (mínimo 1), ease cai 0,15 (mínimo 1,30), conta um acerto
            "2.50, 0,  0, 0, hard,  2.35, 1, 1, 0",
            "2.50, 1,  1, 0, hard,  2.35, 1, 2, 0",
            "2.50, 3,  2, 0, hard,  2.35, 4, 3, 0",
            "2.50, 10, 3, 0, hard,  2.35, 12, 4, 0",
            "2.50, 20, 3, 0, hard,  2.35, 24, 4, 0",
            "1.40, 10, 3, 0, hard,  1.30, 12, 4, 0",
            "1.30, 10, 3, 0, hard,  1.30, 12, 4, 0",
            // good: 1 dia, depois 3, depois intervalo x ease (meio para cima); ease não muda
            "2.50, 0,  0, 0, good,  2.50, 1, 1, 0",
            "2.50, 1,  1, 0, good,  2.50, 3, 2, 0",
            "2.50, 3,  2, 0, good,  2.50, 8, 3, 0",
            "2.50, 8,  3, 0, good,  2.50, 20, 4, 0",
            "2.50, 21, 4, 0, good,  2.50, 53, 5, 0",
            "2.30, 5,  2, 0, good,  2.30, 12, 3, 0",
            "1.30, 3,  2, 1, good,  1.30, 4, 3, 1",
            // easy: 3 dias, depois 6, depois intervalo x ease x 1,3; ease sobe 0,15 (máximo 3,00)
            "2.50, 0,  0, 0, easy,  2.65, 3, 1, 0",
            "2.65, 3,  1, 0, easy,  2.80, 6, 2, 0",
            "2.80, 6,  2, 0, easy,  2.95, 22, 3, 0",
            "2.95, 22, 3, 0, easy,  3.00, 84, 4, 0",
            "3.00, 84, 4, 0, easy,  3.00, 328, 5, 0",
            "2.50, 10, 2, 0, easy,  2.65, 33, 3, 0",
            // os mesmos casos do teste do scheduleCard (TypeScript)
            "1.35, 9,  3, 0, again, 1.30, 0, 0, 1",
            "2.50, 25, 2, 0, hard,  2.35, 30, 3, 0",
            "1.40, 5,  2, 1, hard,  1.30, 6, 3, 1",
            "1.30, 5,  2, 0, good,  1.30, 7, 3, 0",
            "3.00, 10, 4, 0, easy,  3.00, 39, 5, 0",
            "2.50, 10, 3, 0, easy,  2.65, 33, 4, 0",
    })
    void appliesTheContractFormulas(
            String ease, int interval, int reps, int lapses, String grade,
            String expectedEase, int expectedInterval, int expectedReps, int expectedLapses) {
        CardState next = CardScheduler.schedule(
                state(ease, interval, reps, lapses), ReviewGrade.valueOf(grade.toUpperCase()), DAY);

        assertThat(next.ease()).isEqualByComparingTo(expectedEase);
        assertThat(next.ease().scale()).isEqualTo(2);
        assertThat(next.intervalDays()).isEqualTo(expectedInterval);
        assertThat(next.reps()).isEqualTo(expectedReps);
        assertThat(next.lapses()).isEqualTo(expectedLapses);
        // O próximo dia conta a partir do dia da revisão, não da data que estava marcada.
        assertThat(next.dueOn()).isEqualTo(DAY.plusDays(expectedInterval));
    }

    @Test
    void halfRoundsUp() {
        // 5 x 2,30 = 11,5 -> 12; 10 x 1,35 = 13,5 -> 14; 10 x 2,50 x 1,3 = 32,5 -> 33.
        assertThat(CardScheduler.schedule(state("2.30", 5, 2, 0), ReviewGrade.GOOD, DAY).intervalDays())
                .isEqualTo(12);
        assertThat(CardScheduler.schedule(state("1.35", 10, 2, 0), ReviewGrade.GOOD, DAY).intervalDays())
                .isEqualTo(14);
        assertThat(CardScheduler.schedule(state("2.50", 10, 2, 0), ReviewGrade.EASY, DAY).intervalDays())
                .isEqualTo(33);
    }

    @Test
    void theIntervalNeverPassesTheCap() {
        CardState huge = state("3.00", 30000, 9, 0);

        CardState good = CardScheduler.schedule(huge, ReviewGrade.GOOD, DAY);
        CardState easy = CardScheduler.schedule(huge, ReviewGrade.EASY, DAY);
        CardState hard = CardScheduler.schedule(state("3.00", 36500, 9, 0), ReviewGrade.HARD, DAY);

        assertThat(good.intervalDays()).isEqualTo(CardScheduler.MAX_INTERVAL_DAYS);
        assertThat(easy.intervalDays()).isEqualTo(CardScheduler.MAX_INTERVAL_DAYS);
        assertThat(hard.intervalDays()).isEqualTo(CardScheduler.MAX_INTERVAL_DAYS);
        assertThat(easy.dueOn()).isEqualTo(DAY.plusDays(CardScheduler.MAX_INTERVAL_DAYS));
    }

    @Test
    void aMissedCardComesBackTheSameDayAndRestartsTheClimb() {
        CardState card = CardScheduler.schedule(CardScheduler.initial(DAY), ReviewGrade.GOOD, DAY);
        card = CardScheduler.schedule(card, ReviewGrade.GOOD, DAY.plusDays(1));
        assertThat(card.intervalDays()).isEqualTo(3);

        CardState missed = CardScheduler.schedule(card, ReviewGrade.AGAIN, DAY.plusDays(4));

        assertThat(missed.dueOn()).isEqualTo(DAY.plusDays(4));
        assertThat(missed.intervalDays()).isZero();
        assertThat(missed.reps()).isZero();
        assertThat(missed.lapses()).isEqualTo(1);
        // Recomeça: 1 dia, depois 3.
        CardState again = CardScheduler.schedule(missed, ReviewGrade.GOOD, DAY.plusDays(4));
        assertThat(again.intervalDays()).isEqualTo(1);
        assertThat(CardScheduler.schedule(again, ReviewGrade.GOOD, DAY.plusDays(5)).intervalDays()).isEqualTo(3);
    }

    @Test
    void easeStaysBetweenTheLimitsNoMatterHowManyReviews() {
        CardState card = CardScheduler.initial(DAY);
        for (int i = 0; i < 30; i++) {
            card = CardScheduler.schedule(card, ReviewGrade.AGAIN, DAY);
        }
        assertThat(card.ease()).isEqualByComparingTo("1.30");
        assertThat(card.lapses()).isEqualTo(30);

        for (int i = 0; i < 30; i++) {
            card = CardScheduler.schedule(card, ReviewGrade.EASY, DAY);
        }
        assertThat(card.ease()).isEqualByComparingTo("3.00");
        assertThat(card.intervalDays()).isLessThanOrEqualTo(CardScheduler.MAX_INTERVAL_DAYS);
    }

    /** Aplica as notas em sequência, cada uma no dia em que o cartão vencia (como o {@code run} do front). */
    private static List<CardState> run(ReviewGrade... grades) {
        CardState state = CardScheduler.initial(DAY);
        List<CardState> steps = new ArrayList<>();
        for (ReviewGrade grade : grades) {
            state = CardScheduler.schedule(state, grade, state.dueOn());
            steps.add(state);
        }
        return steps;
    }

    @Test
    void goodClimbsOneThreeEightTwentyFifty() {
        List<CardState> steps = run(GOOD, GOOD, GOOD, GOOD, GOOD);

        assertThat(steps.stream().map(CardState::intervalDays)).containsExactly(1, 3, 8, 20, 50);
        assertThat(steps.stream().map(CardState::reps)).containsExactly(1, 2, 3, 4, 5);
        assertThat(steps).allSatisfy(step -> assertThat(step.ease()).isEqualByComparingTo("2.50"));
    }

    @Test
    void easyClimbsThreeSixTwentyTwoEightyFourAndTheEaseTopsAtThree() {
        List<CardState> steps = run(EASY, EASY, EASY, EASY);

        assertThat(steps.stream().map(CardState::intervalDays)).containsExactly(3, 6, 22, 84);
        assertThat(steps.stream().map(step -> step.ease().toPlainString()))
                .containsExactly("2.65", "2.80", "2.95", "3.00");
    }

    @Test
    void missingAfterMasteringRestartsFromOneDayKeepingTheLowerEase() {
        List<CardState> steps = run(GOOD, GOOD, GOOD, GOOD, AGAIN, GOOD, GOOD);

        assertThat(steps.get(3).intervalDays()).isEqualTo(20);
        assertThat(steps.get(3).reps()).isEqualTo(4);
        assertThat(steps.get(4)).isEqualTo(
                new CardState(new BigDecimal("2.30"), 0, 0, 1, steps.get(3).dueOn()));
        assertThat(steps.get(5).intervalDays()).isEqualTo(1);
        assertThat(steps.get(6).intervalDays()).isEqualTo(3);
        assertThat(steps.get(6).reps()).isEqualTo(2);
    }

    @Test
    void theDueDateCrossesMonthsYearsAndLeapDays() {
        CardState threeDays = new CardState(new BigDecimal("2.50"), 3, 1, 0, DAY);
        CardState eightDays = new CardState(new BigDecimal("2.50"), 8, 2, 0, DAY);

        // good com reps 1 = 3 dias; good com intervalo 8 e reps 2 = 20 dias
        assertThat(CardScheduler.schedule(threeDays, ReviewGrade.GOOD, LocalDate.parse("2026-12-30")).dueOn())
                .isEqualTo(LocalDate.parse("2027-01-02"));
        assertThat(CardScheduler.schedule(eightDays, ReviewGrade.GOOD, LocalDate.parse("2027-02-10")).dueOn())
                .isEqualTo(LocalDate.parse("2027-03-02"));
        assertThat(CardScheduler.schedule(threeDays, ReviewGrade.GOOD, LocalDate.parse("2028-02-27")).dueOn())
                .isEqualTo(LocalDate.parse("2028-03-01"));
    }

    @Test
    void theEaseAlwaysHasTwoDecimalsAfterAnySequence() {
        List<CardState> steps = run(HARD, HARD, HARD, EASY, EASY, AGAIN);

        assertThat(steps).allSatisfy(step -> assertThat(step.ease().scale()).isEqualTo(2));
    }
}
