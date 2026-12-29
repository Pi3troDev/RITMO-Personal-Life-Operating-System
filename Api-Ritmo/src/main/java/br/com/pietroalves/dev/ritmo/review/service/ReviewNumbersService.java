package br.com.pietroalves.dev.ritmo.review.service;

import br.com.pietroalves.dev.ritmo.habit.model.HabitStats;
import br.com.pietroalves.dev.ritmo.review.dto.ReviewNumbers;
import br.com.pietroalves.dev.ritmo.review.model.ReviewPeriod;
import br.com.pietroalves.dev.ritmo.review.repository.ReviewNumbersStore;
import br.com.pietroalves.dev.ritmo.review.repository.ReviewNumbersStore.GoalActivity;
import br.com.pietroalves.dev.ritmo.review.repository.ReviewNumbersStore.HabitMark;
import br.com.pietroalves.dev.ritmo.review.repository.ReviewNumbersStore.HabitRule;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** Junta os números de um intervalo de dias. Módulo sem registro vira nulo. */
@Service
public class ReviewNumbersService {

    private final ReviewNumbersStore numbers;

    public ReviewNumbersService(ReviewNumbersStore numbers) {
        this.numbers = numbers;
    }

    /**
     * @param days intervalo que já aconteceu (o fim não passa de hoje)
     * @param zone fuso do usuário, para saber onde cada dia começa e termina
     */
    ReviewNumbers of(UUID userId, ReviewPeriod days, ZoneId zone) {
        LocalDate from = days.start();
        LocalDate to = days.end();
        Instant start = from.atStartOfDay(zone).toInstant();
        Instant end = to.plusDays(1).atStartOfDay(zone).toInstant();

        var tasks = numbers.tasks(userId, from, to, start, end);
        var study = numbers.study(userId, from, to);
        var reading = numbers.reading(userId, from, to);
        var finance = numbers.finance(userId, from, to);
        var health = numbers.health(userId, from, to);
        var spiritual = numbers.spiritual(userId, from, to);
        Map<String, Integer> moods = numbers.moods(userId, from, to);

        return new ReviewNumbers(
                tasks.completed() + tasks.unfinished() == 0
                        ? null
                        : new ReviewNumbers.Tasks(tasks.completed(), tasks.unfinished()),
                habits(userId, days),
                study.sessions() == 0 ? null : new ReviewNumbers.Study(study.minutes(), study.sessions()),
                reading.pages() + reading.booksFinished() == 0
                        ? null
                        : new ReviewNumbers.Reading(reading.pages(), reading.days(), reading.booksFinished()),
                finance.transactions() == 0
                        ? null
                        : new ReviewNumbers.Finance(
                                finance.incomeCents(), finance.expenseCents(), finance.reservedCents()),
                health.workouts() + health.waterDays() + health.sleepNights() == 0
                        ? null
                        : new ReviewNumbers.Health(
                                health.workouts(), health.workoutMinutes(), health.waterDays(),
                                health.averageWaterMl(), health.sleepNights(), health.averageSleepMinutes()),
                spiritual.chapters() + spiritual.prayers() == 0
                        ? null
                        : new ReviewNumbers.Spiritual(
                                spiritual.chapters(), spiritual.prayerDays(), spiritual.prayers(),
                                spiritual.prayerMinutes()),
                goals(numbers.goals(userId, from, to, start, end)),
                moods.isEmpty() ? null : moods);
    }

    private ReviewNumbers.Habits habits(UUID userId, ReviewPeriod days) {
        List<HabitMark> marks = numbers.habitMarks(userId, days.start(), days.end());
        return marks.isEmpty() ? null : count(numbers.habitRules(userId), marks, days);
    }

    /**
     * Previsto é o dia que a regra da época marcava, a partir de quando o hábito passou a existir. Dia de
     * folga sai da conta, como na tela de Hábitos.
     */
    static ReviewNumbers.Habits count(List<HabitRule> rules, List<HabitMark> marks, ReviewPeriod days) {
        Map<UUID, NavigableMap<LocalDate, Integer>> schedules = new HashMap<>();
        rules.forEach(rule -> schedules
                .computeIfAbsent(rule.habitId(), id -> new TreeMap<>())
                .put(rule.validFrom(), rule.weekdays()));
        Map<UUID, Map<LocalDate, String>> recorded = marks.stream()
                .collect(Collectors.groupingBy(
                        HabitMark::habitId, Collectors.toMap(HabitMark::day, HabitMark::status)));

        int expected = 0;
        for (var habit : schedules.entrySet()) {
            NavigableMap<LocalDate, Integer> schedule = habit.getValue();
            Map<LocalDate, String> own = recorded.getOrDefault(habit.getKey(), Map.of());
            for (LocalDate day = days.start(); !day.isAfter(days.end()); day = day.plusDays(1)) {
                if (!day.isBefore(schedule.firstKey())
                        && HabitStats.scheduled(schedule, day)
                        && !"skipped".equals(own.get(day))) {
                    expected++;
                }
            }
        }
        int done = (int) marks.stream().filter(mark -> "done".equals(mark.status())).count();
        int skipped = (int) marks.stream().filter(mark -> "skipped".equals(mark.status())).count();
        return new ReviewNumbers.Habits(done, expected, skipped);
    }

    /** Sem nenhum objetivo com registro, a parte inteira fica de fora. */
    private static ReviewNumbers.Goals goals(List<GoalActivity> all) {
        List<ReviewNumbers.Goal> moved = new ArrayList<>();
        List<String> idle = new ArrayList<>();
        for (GoalActivity goal : all) {
            if (goal.tasksDone() + goal.milestonesDone() + goal.habitDays() + goal.studyMinutes() > 0) {
                moved.add(new ReviewNumbers.Goal(
                        goal.goalId(), goal.name(), goal.tasksDone(), goal.milestonesDone(),
                        goal.habitDays(), goal.studyMinutes()));
            } else if ("active".equals(goal.status())) {
                idle.add(goal.name());
            }
        }
        return moved.isEmpty() ? null : new ReviewNumbers.Goals(moved, idle);
    }
}
