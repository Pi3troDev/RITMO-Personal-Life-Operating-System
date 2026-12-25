package br.com.pietroalves.dev.ritmo.insight.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

/** As regras sozinhas, com registros montados à mão. Hoje é uma quarta-feira. */
class InsightRulesTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);

    private final List<LocalDate> completions = new ArrayList<>();
    private final List<InsightData.HabitLog> habits = new ArrayList<>();
    private final Map<LocalDate, Integer> sleep = new HashMap<>();
    private final Map<LocalDate, Boolean> moods = new HashMap<>();
    private final List<InsightData.AreaTime> agenda = new ArrayList<>();
    private final List<InsightData.Expense> expenses = new ArrayList<>();
    private final List<InsightData.Amount> studies = new ArrayList<>();
    private final List<InsightData.Amount> reading = new ArrayList<>();

    private InsightData data() {
        return new InsightData(TODAY, completions, habits, sleep, moods, agenda, expenses, studies, reading);
    }

    private static LocalDate ago(int days) {
        return TODAY.minusDays(days);
    }

    private Pattern pattern(InsightRule rule) {
        Insight result = rule.evaluate(data());
        assertThat(result).isInstanceOf(Pattern.class);
        return (Pattern) result;
    }

    private Pending pending(InsightRule rule) {
        Insight result = rule.evaluate(data());
        assertThat(result).isInstanceOf(Pending.class);
        return (Pending) result;
    }

    @Test
    void withNoRecordsEveryRuleSaysWhatIsMissing() {
        assertThat(InsightRules.ALL).hasSize(InsightKind.values().length).allSatisfy(rule -> {
            Pending missing = pending(rule);
            assertThat(missing.have()).isZero();
            assertThat(missing.need()).isPositive();
            assertThat(missing.hint()).isNotBlank();
        });
    }

    @Test
    void weekdayNeedsTwentyTasksOnTenDays() {
        IntStream.range(0, 19).forEach(i -> completions.add(ago(i)));
        assertThat(pending(new WeekdayTasksRule()).have()).isEqualTo(19);

        completions.clear();
        IntStream.range(0, 20).forEach(i -> completions.add(TODAY));
        Pending oneDay = pending(new WeekdayTasksRule());
        assertThat(oneDay.have()).isEqualTo(1);
        assertThat(oneDay.need()).isEqualTo(10);
    }

    @Test
    void weekdayNamesTheStrongestDayTiesAndNoHighlight() {
        IntStream.range(0, 14).forEach(i -> completions.add(ago(i)));
        IntStream.range(0, 6).forEach(i -> completions.add(ago(1))); // terça
        Pattern tuesday = pattern(new WeekdayTasksRule());
        assertThat(tuesday.statement()).contains("terça-feira: 8 de 20");
        assertThat(tuesday.chart()).hasSize(7);
        assertThat(tuesday.sample()).contains("20 tarefas", "14 dias");

        completions.clear();
        IntStream.range(0, 14).forEach(i -> completions.add(ago(i)));
        IntStream.range(0, 3).forEach(i -> {
            completions.add(ago(1));
            completions.add(ago(2));
        });
        assertThat(pattern(new WeekdayTasksRule()).statement()).contains("Segunda-feira e terça-feira empataram");

        completions.clear();
        IntStream.range(0, 21).forEach(i -> completions.add(ago(i)));
        assertThat(pattern(new WeekdayTasksRule()).statement()).startsWith("Nenhum dia");
    }

    @Test
    void weekdayIgnoresWhatIsOlderThanTheWindow() {
        IntStream.range(0, 40).forEach(i -> completions.add(ago(WeekdayTasksRule.WINDOW_DAYS + i)));
        assertThat(pending(new WeekdayTasksRule()).have()).isZero();
    }

    private void habit(LocalDate since, Set<LocalDate> done, Set<LocalDate> skipped) {
        habits.add(new InsightData.HabitLog(new TreeMap<>(Map.of(since, 127)), done, skipped));
    }

    private static Set<LocalDate> daysAgo(int from, int to) {
        Set<LocalDate> days = new HashSet<>();
        IntStream.rangeClosed(from, to).forEach(i -> days.add(ago(i)));
        return days;
    }

    @Test
    void habitTrendNeedsBothPeriods() {
        habit(ago(20), Set.of(), Set.of());
        Pending missing = pending(new HabitTrendRule());
        assertThat(missing.have()).isEqualTo(14);
        assertThat(missing.need()).isEqualTo(28);
    }

    @Test
    void habitTrendComparesDoneOverExpectedWithoutTodayAndSkips() {
        habit(ago(100), daysAgo(0, 42), Set.of(ago(56)));
        Pattern up = pattern(new HabitTrendRule());
        assertThat(up.statement()).contains("subiu", "100%", "52%");
        assertThat(up.sample()).contains("28 de 28", "14 de 27");

        habits.clear();
        habit(ago(100), Set.of(), Set.of());
        assertThat(pattern(new HabitTrendRule()).statement()).contains("parecida");

        habits.clear();
        habit(ago(100), daysAgo(29, 56), Set.of());
        assertThat(pattern(new HabitTrendRule()).statement()).contains("caiu");
    }

    private void night(int daysAgo, int minutes, boolean good) {
        sleep.put(ago(daysAgo), minutes);
        moods.put(ago(daysAgo), good);
    }

    @Test
    void sleepMoodNeedsPairsInBothGroups() {
        IntStream.range(0, 13).forEach(i -> night(i, 420, true));
        assertThat(pending(new SleepMoodRule()).have()).isEqualTo(13);
        night(13, 420, true);
        Pending oneGroup = pending(new SleepMoodRule());
        assertThat(oneGroup.have()).isEqualTo(5);
        assertThat(oneGroup.need()).isEqualTo(10);
    }

    @Test
    void sleepMoodComparesAveragesWithoutClaimingACause() {
        IntStream.range(0, 7).forEach(i -> night(i, 450, true));
        IntStream.range(7, 14).forEach(i -> night(i, 390, false));
        Pattern longer = pattern(new SleepMoodRule());
        assertThat(longer.statement()).contains("mais longo");
        assertThat(longer.chart()).extracting(Pattern.Point::display).containsExactly("7h30", "6h30");
        assertThat(longer.sample()).contains("14 dias", "não uma causa");

        IntStream.range(0, 7).forEach(i -> night(i, 300, true));
        assertThat(pattern(new SleepMoodRule()).statement()).contains("mais curto");
        IntStream.range(0, 7).forEach(i -> night(i, 395, true));
        assertThat(pattern(new SleepMoodRule()).statement()).contains("parecido");
    }

    @Test
    void areaTimeRanksAreas() {
        IntStream.range(0, 9).forEach(i -> agenda.add(new InsightData.AreaTime("Trabalho", 60)));
        assertThat(pending(new AreaTimeRule()).have()).isEqualTo(9);

        agenda.add(new InsightData.AreaTime("Estudos", 45));
        Pattern work = pattern(new AreaTimeRule());
        assertThat(work.statement()).contains("“Trabalho”", "9h de 9h45", "92%");
        assertThat(work.chart()).extracting(Pattern.Point::label).containsExactly("Trabalho", "Estudos");

        agenda.add(new InsightData.AreaTime("Estudos", 495));
        assertThat(pattern(new AreaTimeRule()).statement()).contains("empatou");
    }

    private void spend(LocalDate date, String category, long cents, int times) {
        IntStream.range(0, times).forEach(i -> expenses.add(new InsightData.Expense(date, category, cents)));
    }

    @Test
    void spendingComparesTheSameStretchOfEachMonth() {
        spend(TODAY, "Lazer", 1000, 5);
        assertThat(pending(new CategorySpendingRule()).have()).isEqualTo(5);

        LocalDate lastMonth = TODAY.minusMonths(1);
        spend(lastMonth, "Lazer", 3000, 5);
        spend(lastMonth.plusDays(1), "Lazer", 999_999, 1); // depois do mesmo dia: fica de fora
        spend(TODAY, "Moradia", 500, 1);
        Pattern result = pattern(new CategorySpendingRule());
        assertThat(result.statement()).startsWith("Lazer:").contains("50,00", "150,00", "diminuiu");
        assertThat(result.details()).singleElement().asString().startsWith("Moradia:").contains("aumentou");
        assertThat(result.sample()).contains("6 despesas", "5 no anterior até o dia 16");
    }

    @Test
    void spendingSaysWhenNothingChanged() {
        spend(TODAY, "Lazer", 1000, 5);
        spend(TODAY.minusMonths(1), "Lazer", 1000, 5);
        assertThat(pattern(new CategorySpendingRule()).statement()).contains("iguais");
    }

    @Test
    void rhythmComparesFourWeeksAndDrawsEight() {
        List.of(0, 1, 2).forEach(i -> studies.add(new InsightData.Amount(ago(i), 60)));
        assertThat(pending(RhythmRule.study()).have()).isEqualTo(3);

        List.of(28, 29, 55).forEach(i -> studies.add(new InsightData.Amount(ago(i), 30)));
        Pattern study = pattern(RhythmRule.study());
        assertThat(study.statement()).contains("3h de estudo em 3 dias", "1h30 em 3 dias");
        assertThat(study.chart()).hasSize(8);
        assertThat(study.chart().get(7).value()).isEqualTo(180);
        assertThat(study.chart().get(0).value()).isEqualTo(30);

        List.of(0, 1, 2, 30, 31, 32).forEach(i -> reading.add(new InsightData.Amount(ago(i), 1)));
        assertThat(pattern(RhythmRule.reading()).statement()).contains("3 páginas de leitura");
    }

    @Test
    void writesDurationsAndCounts() {
        assertThat(Phrases.duration(45)).isEqualTo("45min");
        assertThat(Phrases.duration(120)).isEqualTo("2h");
        assertThat(Phrases.duration(125)).isEqualTo("2h05");
        assertThat(Phrases.count(1, "página", "páginas")).isEqualTo("1 página");
    }
}
