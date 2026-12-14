package br.com.pietroalves.dev.ritmo.habit.service;

import br.com.pietroalves.dev.ritmo.area.repository.AreaRepository;
import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.habit.dto.CheckinRequest;
import br.com.pietroalves.dev.ritmo.habit.dto.CheckinResponse;
import br.com.pietroalves.dev.ritmo.habit.dto.DayHabit;
import br.com.pietroalves.dev.ritmo.habit.dto.HabitRequest;
import br.com.pietroalves.dev.ritmo.habit.dto.HabitResponse;
import br.com.pietroalves.dev.ritmo.habit.model.CheckinStatus;
import br.com.pietroalves.dev.ritmo.habit.model.Habit;
import br.com.pietroalves.dev.ritmo.habit.model.HabitCheckin;
import br.com.pietroalves.dev.ritmo.habit.model.HabitSchedule;
import br.com.pietroalves.dev.ritmo.habit.model.HabitStats;
import br.com.pietroalves.dev.ritmo.habit.repository.HabitCheckinRepository;
import br.com.pietroalves.dev.ritmo.habit.repository.HabitRepository;
import br.com.pietroalves.dev.ritmo.habit.repository.HabitScheduleRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Hábitos, seus registros diários e o que o Meu Dia precisa saber deles. */
@Service
public class HabitService {

    static final int MAX_PER_USER = 50;

    /** Pouco mais de um ano, o bastante para um mapa anual. */
    static final int MAX_RANGE_DAYS = 400;

    private static final LocalDate OLDEST_DAY = LocalDate.of(2000, 1, 1);

    private final HabitRepository habits;
    private final HabitScheduleRepository schedules;
    private final HabitCheckinRepository checkins;
    private final AreaRepository areas;
    private final UserZone zones;
    private final Clock clock;

    public HabitService(
            HabitRepository habits,
            HabitScheduleRepository schedules,
            HabitCheckinRepository checkins,
            AreaRepository areas,
            UserZone zones,
            Clock clock) {
        this.habits = habits;
        this.schedules = schedules;
        this.checkins = checkins;
        this.areas = areas;
        this.zones = zones;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<HabitResponse> list(UUID userId) {
        List<Habit> own = habits.findByUserIdOrderByCreatedAt(userId);
        List<UUID> ids = own.stream().map(Habit::getId).toList();
        Map<UUID, NavigableMap<LocalDate, Integer>> rules = rules(ids);
        Map<UUID, Map<LocalDate, CheckinStatus>> marks = marks(checkins.findByHabitIdIn(ids));
        LocalDate today = today(userId);
        return own.stream()
                .map(habit -> view(habit, rules.get(habit.getId()), marks.get(habit.getId()), today))
                .toList();
    }

    @Transactional
    public HabitResponse create(UUID userId, HabitRequest request) {
        if (habits.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " hábitos. Exclua um para criar outro.");
        }
        requireOwnedArea(userId, request.areaId());
        Habit habit = new Habit(userId);
        habit.change(request);
        Habit saved = habits.saveAndFlush(habit);
        schedules.save(new HabitSchedule(saved.getId(), today(userId), saved.effectiveWeekdays()));
        return response(userId, saved);
    }

    @Transactional
    public HabitResponse update(UUID userId, UUID habitId, HabitRequest request) {
        Habit habit = require(userId, habitId);
        requireOwnedArea(userId, request.areaId());
        int before = habit.effectiveWeekdays();
        habit.change(request);
        if (habit.effectiveWeekdays() != before) {
            schedules.save(new HabitSchedule(habitId, today(userId), habit.effectiveWeekdays()));
        }
        return response(userId, habit);
    }

    @Transactional
    public void delete(UUID userId, UUID habitId) {
        habits.delete(require(userId, habitId));
    }

    @Transactional(readOnly = true)
    public List<CheckinResponse> checkins(UUID userId, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) >= MAX_RANGE_DAYS) {
            throw new InvalidRequestException("Período inválido: use de 1 a " + MAX_RANGE_DAYS + " dias.");
        }
        List<UUID> ids = habits.findByUserIdOrderByCreatedAt(userId).stream().map(Habit::getId).toList();
        return checkins.findByHabitIdInAndDayBetween(ids, from, to).stream()
                .map(CheckinResponse::from)
                .toList();
    }

    @Transactional
    public CheckinResponse mark(UUID userId, UUID habitId, LocalDate day, CheckinRequest request) {
        Habit habit = require(userId, habitId);
        if (day.isBefore(OLDEST_DAY) || day.isAfter(today(userId))) {
            throw new InvalidRequestException("Só é possível registrar de hoje para trás.");
        }
        CheckinStatus status = CheckinStatus.SKIPPED;
        Integer amount = null;
        if (request.status() != CheckinStatus.SKIPPED) {
            Integer target = habit.getTargetValue();
            amount = target == null ? null : request.value() == null ? target : request.value();
            status = target == null || amount >= target ? CheckinStatus.DONE : CheckinStatus.PARTIAL;
        }
        return CheckinResponse.from(checkins.save(new HabitCheckin(habitId, day, status, amount)));
    }

    @Transactional
    public void unmark(UUID userId, UUID habitId, LocalDate day) {
        require(userId, habitId);
        checkins.findById(new HabitCheckin.Key(habitId, day)).ifPresent(checkins::delete);
    }

    /** Os hábitos previstos para o dia, mais os que foram registrados nele mesmo sem previsão. */
    @Transactional(readOnly = true)
    public List<DayHabit> forDay(UUID userId, LocalDate day) {
        List<Habit> own = habits.findByUserIdOrderByCreatedAt(userId);
        List<UUID> ids = own.stream().map(Habit::getId).toList();
        Map<UUID, NavigableMap<LocalDate, Integer>> rules = rules(ids);
        Map<UUID, Map<LocalDate, CheckinStatus>> marks =
                marks(checkins.findByHabitIdInAndDayBetween(ids, day, day));
        List<DayHabit> result = new ArrayList<>();
        for (Habit habit : own) {
            CheckinStatus status = marks.getOrDefault(habit.getId(), Map.of()).get(day);
            if (status != null || HabitStats.scheduled(rules.get(habit.getId()), day)) {
                result.add(new DayHabit(habit.getId(), habit.getName(), habit.getAreaId(), status));
            }
        }
        return result;
    }

    private HabitResponse response(UUID userId, Habit habit) {
        List<UUID> id = List.of(habit.getId());
        Map<LocalDate, CheckinStatus> marks = marks(checkins.findByHabitIdIn(id)).get(habit.getId());
        return view(habit, rules(id).get(habit.getId()), marks, today(userId));
    }

    private static HabitResponse view(
            Habit habit,
            NavigableMap<LocalDate, Integer> rules,
            Map<LocalDate, CheckinStatus> marks,
            LocalDate today) {
        Map<LocalDate, CheckinStatus> recorded = marks == null ? Map.of() : marks;
        return HabitResponse.from(habit, rules, HabitStats.of(rules, recorded, today));
    }

    private Map<UUID, NavigableMap<LocalDate, Integer>> rules(List<UUID> ids) {
        Map<UUID, NavigableMap<LocalDate, Integer>> rules = new HashMap<>();
        for (HabitSchedule schedule : schedules.findByHabitIdIn(ids)) {
            rules.computeIfAbsent(schedule.getHabitId(), id -> new TreeMap<>())
                    .put(schedule.getValidFrom(), schedule.getWeekdays());
        }
        return rules;
    }

    private static Map<UUID, Map<LocalDate, CheckinStatus>> marks(List<HabitCheckin> list) {
        return list.stream().collect(Collectors.groupingBy(
                HabitCheckin::getHabitId, Collectors.toMap(HabitCheckin::getDay, HabitCheckin::getStatus)));
    }

    private LocalDate today(UUID userId) {
        return LocalDate.now(clock.withZone(zones.of(userId)));
    }

    private Habit require(UUID userId, UUID habitId) {
        return habits.findByIdAndUserId(habitId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Hábito não encontrado."));
    }

    private void requireOwnedArea(UUID userId, UUID areaId) {
        if (areaId != null && areas.findByIdAndUserId(areaId, userId).isEmpty()) {
            throw new ResourceNotFoundException("Área não encontrada.");
        }
    }
}
