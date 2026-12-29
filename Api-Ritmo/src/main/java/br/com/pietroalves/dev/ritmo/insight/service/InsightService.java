package br.com.pietroalves.dev.ritmo.insight.service;

import br.com.pietroalves.dev.ritmo.agenda.model.Recurrence;
import br.com.pietroalves.dev.ritmo.insight.dto.InsightsResponse;
import br.com.pietroalves.dev.ritmo.insight.model.Insight;
import br.com.pietroalves.dev.ritmo.insight.model.InsightData;
import br.com.pietroalves.dev.ritmo.insight.model.InsightRules;
import br.com.pietroalves.dev.ritmo.insight.model.Pattern;
import br.com.pietroalves.dev.ritmo.insight.model.Pending;
import br.com.pietroalves.dev.ritmo.insight.repository.InsightDataStore;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Junta os registros da pessoa e aplica as regras. Nada sai do servidor: não há IA, serviço externo nem
 * gravação; os padrões são recalculados a cada pedido.
 */
@Service
public class InsightService {

    /** Quanto de histórico as regras precisam: a maior janela é a de 90 dias. */
    private static final int HISTORY_DAYS = 90;

    private static final int AGENDA_DAYS = 30;
    private static final int MINUTES_PER_DAY = 24 * 60;

    private final InsightDataStore data;
    private final UserZone zones;
    private final Clock clock;

    public InsightService(InsightDataStore data, UserZone zones, Clock clock) {
        this.data = data;
        this.zones = zones;
        this.clock = clock;
    }

    /** Os padrões do usuário hoje, no fuso dele. */
    @Transactional(readOnly = true)
    public InsightsResponse insights(UUID userId) {
        ZoneId zone = zones.of(userId);
        Instant now = clock.instant();
        LocalDate today = now.atZone(zone).toLocalDate();
        InsightData records = load(userId, zone, now, today);
        List<Insight> results =
                InsightRules.ALL.stream().map(rule -> rule.evaluate(records)).toList();
        return new InsightsResponse(
                today,
                results.stream().filter(Pattern.class::isInstance).map(Pattern.class::cast).toList(),
                results.stream().filter(Pending.class::isInstance).map(Pending.class::cast).toList());
    }

    private InsightData load(UUID userId, ZoneId zone, Instant now, LocalDate today) {
        LocalDate since = today.minusDays(HISTORY_DAYS - 1L);
        Map<LocalDate, Integer> sleep = new HashMap<>();
        data.sleep(userId, since).forEach(night -> {
            int minutes = (int) Duration.between(night.bedTime(), night.wakeTime()).toMinutes();
            // Deitar "depois" da hora de acordar quer dizer que passou da meia-noite.
            sleep.put(night.wokeOn(), minutes > 0 ? minutes : minutes + MINUTES_PER_DAY);
        });
        Map<LocalDate, Boolean> moods = new HashMap<>();
        data.moods(userId, since).forEach(mood -> moods.put(mood.day(), mood.good()));
        return new InsightData(
                today,
                data.completions(userId, since.atStartOfDay(zone).toInstant()).stream()
                        .map(instant -> instant.atZone(zone).toLocalDate())
                        .toList(),
                habits(userId, since),
                sleep,
                moods,
                agenda(userId, zone, now, today),
                data.expenses(userId, today.minusMonths(1).withDayOfMonth(1), today),
                data.studies(userId, since),
                data.reading(userId, since));
    }

    private List<InsightData.HabitLog> habits(UUID userId, LocalDate since) {
        Map<UUID, InsightData.HabitLog> habits = new HashMap<>();
        data.habitSchedules(userId).forEach(row -> habits.computeIfAbsent(
                        row.habitId(),
                        id -> new InsightData.HabitLog(new TreeMap<>(), new HashSet<>(), new HashSet<>()))
                .schedule()
                .put(row.from(), row.weekdays()));
        data.habitCheckins(userId, since).forEach(row -> {
            InsightData.HabitLog habit = habits.get(row.habitId());
            if (habit != null) {
                (row.done() ? habit.done() : habit.skipped()).add(row.day());
            }
        });
        return List.copyOf(habits.values());
    }

    /** Os compromissos que já terminaram nos últimos 30 dias, com as repetições abertas dia a dia. */
    private List<InsightData.AreaTime> agenda(UUID userId, ZoneId zone, Instant now, LocalDate today) {
        LocalDate first = today.minusDays(AGENDA_DAYS - 1L);
        List<InsightData.AreaTime> result = new ArrayList<>();
        for (InsightDataStore.EventRow event : data.events(userId, first.atStartOfDay(zone).toInstant(), now)) {
            Duration length = Duration.between(event.startsAt(), event.endsAt());
            int minutes = (int) Math.min(length.toMinutes(), MINUTES_PER_DAY);
            Recurrence rule = Recurrence.parse(event.recurrence());
            if (rule == null) {
                if (!event.endsAt().isAfter(now)) {
                    result.add(new InsightData.AreaTime(event.area(), minutes));
                }
                continue;
            }
            LocalDate start = event.startsAt().atZone(zone).toLocalDate();
            LocalTime time = event.startsAt().atZone(zone).toLocalTime();
            for (LocalDate day = first; !day.isAfter(today); day = day.plusDays(1)) {
                Instant end = day.atTime(time).atZone(zone).toInstant().plus(length);
                if (rule.occursOn(day, start) && !end.isAfter(now)) {
                    result.add(new InsightData.AreaTime(event.area(), minutes));
                }
            }
        }
        return result;
    }
}
