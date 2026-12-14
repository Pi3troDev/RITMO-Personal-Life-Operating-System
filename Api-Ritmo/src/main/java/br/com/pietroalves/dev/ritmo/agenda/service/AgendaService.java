package br.com.pietroalves.dev.ritmo.agenda.service;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.Event;
import br.com.pietroalves.dev.ritmo.agenda.model.Recurrence;
import br.com.pietroalves.dev.ritmo.agenda.repository.EventRepository;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.google.service.GoogleCalendarService;
import br.com.pietroalves.dev.ritmo.task.dto.TaskResponse;
import br.com.pietroalves.dev.ritmo.task.service.TaskService;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Monta a agenda de um período: eventos (com as séries já expandidas), as tarefas que ganharam horário e,
 * se o usuário conectou, os eventos do Google Calendar; tudo ordenado pelo início e com os conflitos marcados.
 *
 * <p>O período é contado em dias no fuso horário do usuário, e os limites abaixo protegem o servidor de
 * pedidos que gerariam trabalho demais.
 */
@Service
public class AgendaService {

    /** Maior período aceito (o mês da tela tem até 42 dias). */
    static final int MAX_RANGE_DAYS = 62;

    /** Maior quantidade de blocos devolvida de uma vez. */
    static final int MAX_ITEMS = 5_000;

    private final EventRepository events;
    private final TaskService tasks;
    private final UserZone zones;
    private final GoogleCalendarService google;

    public AgendaService(
            EventRepository events, TaskService tasks, UserZone zones, GoogleCalendarService google) {
        this.events = events;
        this.tasks = tasks;
        this.zones = zones;
        this.google = google;
    }

    /**
     * @param userId dono da agenda
     * @param from   primeiro dia (inclusive)
     * @param to     último dia (inclusive)
     */
    // Sem @Transactional de propósito: a chamada ao Google é de rede e não deve segurar uma conexão do banco.
    // Cada leitura abaixo já abre a sua própria transação curta.
    public List<AgendaItem> between(UUID userId, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) >= MAX_RANGE_DAYS) {
            throw new InvalidRequestException("Período inválido: use de 1 a " + MAX_RANGE_DAYS + " dias.");
        }
        ZoneId zone = zones.of(userId);
        Instant rangeStart = from.atStartOfDay(zone).toInstant();
        Instant rangeEnd = to.plusDays(1).atStartOfDay(zone).toInstant();

        List<AgendaItem> items = new ArrayList<>();
        for (Event event : events.findRelevant(userId, rangeStart, rangeEnd)) {
            expand(event, zone, from, to, rangeStart, rangeEnd, items);
        }
        for (TaskResponse task : tasks.scheduledBetween(userId, rangeStart, rangeEnd)) {
            items.add(AgendaItem.ofTask(task));
        }
        for (GoogleEvent googleEvent : google.eventsBetween(userId, rangeStart, rangeEnd, zone)) {
            items.add(AgendaItem.ofGoogle(googleEvent));
        }
        if (items.size() > MAX_ITEMS) {
            throw new InvalidRequestException("Há eventos demais neste período. Escolha um período menor.");
        }

        items.sort(Comparator.comparing(AgendaItem::start).thenComparing(AgendaItem::id));
        return ConflictDetector.flag(items);
    }

    /** Transforma um evento em blocos: um só, se avulso; um por dia em que a série acontece, se recorrente. */
    private void expand(
            Event event,
            ZoneId zone,
            LocalDate from,
            LocalDate to,
            Instant rangeStart,
            Instant rangeEnd,
            List<AgendaItem> out) {
        Recurrence rule = event.recurrenceRule();
        if (rule == null) {
            if (event.getStartsAt().isBefore(rangeEnd) && event.getEndsAt().isAfter(rangeStart)) {
                out.add(AgendaItem.ofEvent(event, event.getStartsAt(), event.getEndsAt()));
            }
            return;
        }
        ZonedDateTime first = event.getStartsAt().atZone(zone);
        LocalDate firstDay = first.toLocalDate();
        LocalTime time = first.toLocalTime();
        Duration length = Duration.between(event.getStartsAt(), event.getEndsAt());

        LocalDate day = from.isAfter(firstDay) ? from : firstDay;
        for (; !day.isAfter(to); day = day.plusDays(1)) {
            if (rule.occursOn(day, firstDay)) {
                // Mantém o horário "de parede" (9h continua 9h) mesmo se o fuso mudar de horário de verão.
                Instant start = day.atTime(time).atZone(zone).toInstant();
                out.add(AgendaItem.ofEvent(event, start, start.plus(length)));
            }
            if (out.size() > MAX_ITEMS) {
                return; // o chamador recusa o pedido; evita continuar calculando
            }
        }
    }
}
