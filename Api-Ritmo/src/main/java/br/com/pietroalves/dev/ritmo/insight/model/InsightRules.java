package br.com.pietroalves.dev.ritmo.insight.model;

import java.util.List;

/** Todas as regras, na ordem da tela. Um padrão novo é uma regra nova nesta lista. */
public final class InsightRules {

    /** As regras em uso. */
    public static final List<InsightRule> ALL = List.of(
            new WeekdayTasksRule(),
            new HabitTrendRule(),
            new SleepMoodRule(),
            new AreaTimeRule(),
            new CategorySpendingRule(),
            RhythmRule.study(),
            RhythmRule.reading());

    private InsightRules() {}
}
