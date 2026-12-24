package br.com.pietroalves.dev.ritmo.health.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.health.dto.HistoryResponse;
import br.com.pietroalves.dev.ritmo.health.dto.MealResponse;
import br.com.pietroalves.dev.ritmo.health.dto.PlanDayResponse;
import br.com.pietroalves.dev.ritmo.health.dto.SleepResponse;
import br.com.pietroalves.dev.ritmo.health.dto.TodayResponse;
import br.com.pietroalves.dev.ritmo.health.dto.WorkoutResponse;
import br.com.pietroalves.dev.ritmo.health.model.Meal;
import br.com.pietroalves.dev.ritmo.health.model.SleepLog;
import br.com.pietroalves.dev.ritmo.health.model.WaterDay;
import br.com.pietroalves.dev.ritmo.health.model.WeeklyActivity;
import br.com.pietroalves.dev.ritmo.health.model.WorkoutLog;
import br.com.pietroalves.dev.ritmo.health.repository.MealRepository;
import br.com.pietroalves.dev.ritmo.health.repository.SleepLogRepository;
import br.com.pietroalves.dev.ritmo.health.repository.WaterDayRepository;
import br.com.pietroalves.dev.ritmo.health.repository.WorkoutLogRepository;
import br.com.pietroalves.dev.ritmo.health.repository.WorkoutPlanDayRepository;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Só leitura: junta os registros para as telas "Hoje" e "Histórico", no fuso do usuário. */
@Service
public class HealthOverviewService {

    static final int MAX_HISTORY_DAYS = 90;
    static final int WEEKS_SHOWN = 8;

    private final WorkoutPlanDayRepository plan;
    private final WorkoutLogRepository workouts;
    private final WaterDayRepository water;
    private final SleepLogRepository sleep;
    private final MealRepository meals;
    private final HealthGoalService goals;
    private final HealthCalendar calendar;

    public HealthOverviewService(
            WorkoutPlanDayRepository plan,
            WorkoutLogRepository workouts,
            WaterDayRepository water,
            SleepLogRepository sleep,
            MealRepository meals,
            HealthGoalService goals,
            HealthCalendar calendar) {
        this.plan = plan;
        this.workouts = workouts;
        this.water = water;
        this.sleep = sleep;
        this.meals = meals;
        this.goals = goals;
        this.calendar = calendar;
    }

    @Transactional(readOnly = true)
    public TodayResponse today(UUID userId) {
        LocalDate today = calendar.today(userId);
        List<WorkoutLog> week = logsBetween(userId, WeeklyActivity.startOf(today), today);
        return new TodayResponse(
                today,
                plan.findByUserIdAndWeekday(userId, today.getDayOfWeek().getValue())
                        .map(PlanDayResponse::from)
                        .orElse(null),
                week.stream()
                        .filter(log -> log.getDoneOn().equals(today))
                        .map(WorkoutResponse::from)
                        .toList(),
                water.findByUserIdAndDrankOn(userId, today).map(WaterDay::getTotalMl).orElse(0),
                sleep.findByUserIdAndWokeOn(userId, today).map(SleepResponse::from).orElse(null),
                mealsOf(meals.findByUserIdAndEatenOnBetweenOrderByEatenOnDescCreatedAtAsc(userId, today, today)),
                WeeklyActivity.lastWeeks(week, today, 1).getFirst(),
                goals.get(userId));
    }

    /**
     * Os últimos dias com registro e a frequência semanal.
     *
     * @param days de 1 a 90, contando hoje
     */
    @Transactional(readOnly = true)
    public HistoryResponse history(UUID userId, int days) {
        if (days < 1 || days > MAX_HISTORY_DAYS) {
            throw new InvalidRequestException("O histórico vai de 1 a " + MAX_HISTORY_DAYS + " dias.");
        }
        LocalDate today = calendar.today(userId);
        LocalDate from = today.minusDays(days - 1L);
        LocalDate firstWeek = WeeklyActivity.startOf(today).minusWeeks(WEEKS_SHOWN - 1L);
        List<WorkoutLog> logs = logsBetween(userId, from.isBefore(firstWeek) ? from : firstWeek, today);

        Map<LocalDate, List<WorkoutLog>> workoutsByDay = logs.stream()
                .filter(log -> !log.getDoneOn().isBefore(from))
                .collect(Collectors.groupingBy(WorkoutLog::getDoneOn));
        Map<LocalDate, Integer> waterByDay = water.findByUserIdAndDrankOnBetween(userId, from, today).stream()
                .filter(day -> day.getTotalMl() > 0)
                .collect(Collectors.toMap(WaterDay::getDrankOn, WaterDay::getTotalMl));
        Map<LocalDate, SleepLog> sleepByDay = sleep.findByUserIdAndWokeOnBetween(userId, from, today).stream()
                .collect(Collectors.toMap(SleepLog::getWokeOn, Function.identity()));
        Map<LocalDate, List<Meal>> mealsByDay = meals
                .findByUserIdAndEatenOnBetweenOrderByEatenOnDescCreatedAtAsc(userId, from, today)
                .stream()
                .collect(Collectors.groupingBy(Meal::getEatenOn));

        TreeSet<LocalDate> recorded = new TreeSet<>(Comparator.reverseOrder());
        recorded.addAll(workoutsByDay.keySet());
        recorded.addAll(waterByDay.keySet());
        recorded.addAll(sleepByDay.keySet());
        recorded.addAll(mealsByDay.keySet());

        List<HistoryResponse.Day> list = recorded.stream()
                .map(date -> new HistoryResponse.Day(
                        date,
                        workoutsByDay.getOrDefault(date, List.of()).stream()
                                .map(WorkoutResponse::from)
                                .toList(),
                        waterByDay.getOrDefault(date, 0),
                        sleepByDay.containsKey(date) ? SleepResponse.from(sleepByDay.get(date)) : null,
                        mealsOf(mealsByDay.getOrDefault(date, List.of()))))
                .toList();
        return new HistoryResponse(list, WeeklyActivity.lastWeeks(logs, today, WEEKS_SHOWN), goals.get(userId));
    }

    private List<WorkoutLog> logsBetween(UUID userId, LocalDate from, LocalDate to) {
        return workouts.findByUserIdAndDoneOnBetweenOrderByDoneOnDescCreatedAtDesc(userId, from, to);
    }

    /** Na ordem do dia (café, almoço, jantar, lanche); a ordem de anotação desempata. */
    private static List<MealResponse> mealsOf(List<Meal> list) {
        return list.stream()
                .sorted(Comparator.comparing(Meal::getKind))
                .map(MealResponse::from)
                .toList();
    }
}
