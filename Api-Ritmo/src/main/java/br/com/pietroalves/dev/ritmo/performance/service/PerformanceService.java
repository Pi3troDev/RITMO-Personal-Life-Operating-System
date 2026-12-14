package br.com.pietroalves.dev.ritmo.performance.service;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import br.com.pietroalves.dev.ritmo.agenda.service.AgendaService;
import br.com.pietroalves.dev.ritmo.day.model.Mood;
import br.com.pietroalves.dev.ritmo.day.service.ReflectionService;
import br.com.pietroalves.dev.ritmo.performance.dto.Performance;
import br.com.pietroalves.dev.ritmo.task.model.TaskCompletion;
import br.com.pietroalves.dev.ritmo.task.service.CompletionService;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Monta a visão de um período (semana ou mês) no fuso do usuário. */
@Service
public class PerformanceService {

    private final CompletionService completions;
    private final AgendaService agenda;
    private final ReflectionService reflections;
    private final UserZone zones;
    private final Clock clock;

    public PerformanceService(
            CompletionService completions,
            AgendaService agenda,
            ReflectionService reflections,
            UserZone zones,
            Clock clock) {
        this.completions = completions;
        this.agenda = agenda;
        this.reflections = reflections;
        this.zones = zones;
        this.clock = clock;
    }

    // Sem @Transactional: a agenda pode chamar o Google, e rede não deve segurar conexão do banco.
    public Performance between(UUID userId, LocalDate from, LocalDate to) {
        // A agenda valida o período (de 1 a 62 dias) antes de qualquer outra consulta.
        List<AgendaItem> items = agenda.between(userId, from, to);
        ZoneId zone = zones.of(userId);

        Map<LocalDate, Integer> events = new HashMap<>();
        for (AgendaItem item : items) {
            if (item.kind() != AgendaKind.TASK && item.status() != EventStatus.CANCELLED) {
                events.merge(item.start().atZone(zone).toLocalDate(), 1, Integer::sum);
            }
        }
        List<TaskCompletion> done = completed(userId, from, to, zone);
        Map<LocalDate, Integer> perDay = new HashMap<>();
        done.forEach(c -> perDay.merge(c.getCompletedAt().atZone(zone).toLocalDate(), 1, Integer::sum));
        Map<LocalDate, Mood> moods = reflections.moods(userId, from, to);

        List<Performance.Day> days = from.datesUntil(to.plusDays(1))
                .map(day -> new Performance.Day(
                        day, perDay.getOrDefault(day, 0), events.getOrDefault(day, 0), moods.get(day)))
                .toList();

        Comparison previous = previous(from, to, LocalDate.now(clock.withZone(zone)));
        int before = completed(userId, previous.from(), previous.to(), zone).size();
        return new Performance(from, to, days, byArea(done), before, previous.toDate());
    }

    private List<TaskCompletion> completed(UUID userId, LocalDate from, LocalDate to, ZoneId zone) {
        return completions.between(
                userId, from.atStartOfDay(zone).toInstant(), to.plusDays(1).atStartOfDay(zone).toInstant());
    }

    /** O período com que se compara. */
    record Comparison(LocalDate from, LocalDate to, boolean toDate) {}

    /**
     * Mês cheio compara com o mês anterior; qualquer outro período, com os mesmos tantos dias antes dele. Se o
     * período atual ainda está em andamento, o anterior conta só até o mesmo dia, para não comparar uma parte
     * com um todo.
     */
    static Comparison previous(LocalDate from, LocalDate to, LocalDate today) {
        boolean month = from.getDayOfMonth() == 1 && to.equals(from.withDayOfMonth(from.lengthOfMonth()));
        LocalDate start = month ? from.minusMonths(1) : from.minusDays(ChronoUnit.DAYS.between(from, to) + 1);
        LocalDate end = from.minusDays(1);
        boolean running = !today.isBefore(from) && today.isBefore(to);
        if (running) {
            LocalDate sameDay = start.plusDays(ChronoUnit.DAYS.between(from, today));
            end = sameDay.isBefore(end) ? sameDay : end;
        }
        return new Comparison(start, end, running);
    }

    private static List<Performance.Area> byArea(List<TaskCompletion> done) {
        Map<UUID, int[]> totals = new HashMap<>();
        for (TaskCompletion completion : done) {
            int[] total = totals.computeIfAbsent(completion.getAreaId(), id -> new int[2]);
            total[0]++;
            total[1] += completion.getMinutes() == null ? 0 : completion.getMinutes();
        }
        List<Performance.Area> areas = new ArrayList<>();
        totals.forEach((id, total) -> areas.add(new Performance.Area(id, total[0], total[1])));
        areas.sort(Comparator.comparingInt(Performance.Area::tasksDone)
                .thenComparingInt(Performance.Area::minutes)
                .reversed());
        return areas;
    }
}
