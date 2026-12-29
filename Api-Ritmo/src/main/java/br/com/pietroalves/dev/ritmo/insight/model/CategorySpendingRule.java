package br.com.pietroalves.dev.ritmo.insight.model;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.stream.Collectors;

/**
 * Despesas por categoria neste mês até hoje e no mês anterior até o mesmo dia, para não comparar uma parte
 * com um mês inteiro.
 */
public final class CategorySpendingRule implements InsightRule {

    static final int MIN_EXPENSES = 5;
    static final int CATEGORIES = 3;

    private record Change(String category, long now, long before) {
        long size() {
            return Math.abs(now - before);
        }
    }

    @Override
    public Insight evaluate(InsightData data) {
        LocalDate today = data.today();
        List<InsightData.Expense> current = between(data, today.withDayOfMonth(1), today);
        LocalDate sameDay = today.minusMonths(1);
        // No último dia do mês, compara com o mês anterior inteiro.
        LocalDate end = today.getDayOfMonth() == today.lengthOfMonth()
                ? sameDay.withDayOfMonth(sameDay.lengthOfMonth())
                : sameDay;
        List<InsightData.Expense> previous = between(data, sameDay.withDayOfMonth(1), end);
        if (current.size() < MIN_EXPENSES || previous.size() < MIN_EXPENSES) {
            return Pending.of(
                    InsightKind.CATEGORY_SPENDING,
                    "São necessárias " + MIN_EXPENSES + " despesas neste mês e " + MIN_EXPENSES
                            + " no anterior, até o mesmo dia.",
                    Math.min(current.size(), MIN_EXPENSES) + Math.min(previous.size(), MIN_EXPENSES),
                    2 * MIN_EXPENSES);
        }
        Map<String, Long> now = totals(current);
        Map<String, Long> before = totals(previous);
        TreeSet<String> names = new TreeSet<>(now.keySet());
        names.addAll(before.keySet());
        List<Change> changes = names.stream()
                .map(name -> new Change(name, now.getOrDefault(name, 0L), before.getOrDefault(name, 0L)))
                .filter(change -> change.size() > 0)
                .sorted(Comparator.comparingLong(Change::size).reversed())
                .limit(CATEGORIES)
                .toList();
        String statement = changes.isEmpty()
                ? "Os gastos de cada categoria ficaram iguais aos do mês anterior, até o mesmo dia."
                : sentence(changes.get(0));
        List<String> details = changes.stream().skip(1).map(CategorySpendingRule::sentence).toList();
        String sample = "%d despesas neste mês até o dia %d e %d no anterior até o dia %d."
                .formatted(current.size(), today.getDayOfMonth(), previous.size(), end.getDayOfMonth());
        return Pattern.of(InsightKind.CATEGORY_SPENDING, statement, details, sample, List.of());
    }

    private static String sentence(Change change) {
        return "%s: %s neste mês, %s no anterior (%s)."
                .formatted(
                        change.category(),
                        Phrases.money(change.now()),
                        Phrases.money(change.before()),
                        change.now() > change.before() ? "aumentou" : "diminuiu");
    }

    private static List<InsightData.Expense> between(InsightData data, LocalDate from, LocalDate to) {
        return data.expenses().stream()
                .filter(expense -> !expense.date().isBefore(from) && !expense.date().isAfter(to))
                .toList();
    }

    private static Map<String, Long> totals(List<InsightData.Expense> expenses) {
        return expenses.stream()
                .collect(Collectors.groupingBy(
                        InsightData.Expense::category, Collectors.summingLong(InsightData.Expense::cents)));
    }
}
