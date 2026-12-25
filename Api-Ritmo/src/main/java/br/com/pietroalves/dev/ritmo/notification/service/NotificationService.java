package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.notification.dto.NoticeResponse;
import br.com.pietroalves.dev.ritmo.notification.dto.NotificationsResponse;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeAction;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import br.com.pietroalves.dev.ritmo.notification.model.NotificationPreferences;
import br.com.pietroalves.dev.ritmo.notification.model.NotificationState;
import br.com.pietroalves.dev.ritmo.notification.repository.NotificationStateRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * A central de avisos: junta as fontes, tira o que foi dispensado e marca o que foi lido.
 *
 * <p>A leitura não abre uma transação única de propósito: a agenda pode chamar o Google, e uma chamada
 * de rede não deve segurar uma conexão do banco.
 */
@Service
public class NotificationService {

    static final int MAX_PER_TYPE = 20;

    /** Marcações mais antigas que isto já não valem e são apagadas. */
    private static final Duration KEEP_STATES = Duration.ofDays(400);

    private static final Comparator<Notice> ORDER = Comparator.comparing((Notice n) -> !n.overdue())
            .thenComparing(Notice::date, Comparator.naturalOrder())
            .thenComparing(Notice::time, Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(Notice::title);

    private final List<NoticeSource> sources;
    private final NotificationStateRepository states;
    private final NotificationPreferenceService preferences;
    private final UserZone zones;
    private final Clock clock;
    private final TransactionTemplate transaction;

    public NotificationService(
            List<NoticeSource> sources,
            NotificationStateRepository states,
            NotificationPreferenceService preferences,
            UserZone zones,
            Clock clock,
            TransactionTemplate transaction) {
        this.sources = sources;
        this.states = states;
        this.preferences = preferences;
        this.zones = zones;
        this.clock = clock;
        this.transaction = transaction;
    }

    /** Os avisos de agora, sem os dispensados. */
    public NotificationsResponse list(UUID userId) {
        NoticeContext context = context(userId);
        Map<String, NotificationState> marks = states.findByUserId(userId).stream()
                .collect(Collectors.toMap(NotificationState::getNoticeKey, Function.identity()));
        Map<NoticeType, Integer> perType = new EnumMap<>(NoticeType.class);
        List<NoticeResponse> items = new ArrayList<>();
        boolean truncated = false;
        for (Notice notice : current(context)) {
            NotificationState mark = marks.get(notice.key());
            if (mark != null && mark.isDismissed()) {
                continue;
            }
            if (perType.merge(notice.type(), 1, Integer::sum) > MAX_PER_TYPE) {
                truncated = true;
                continue;
            }
            items.add(NoticeResponse.from(notice, mark != null));
        }
        int unread = (int) items.stream().filter(item -> !item.read()).count();
        return new NotificationsResponse(context.today(), items, unread, truncated);
    }

    /**
     * Marca um aviso como lido ou dispensado.
     *
     * <p>A chave precisa ser de um aviso que existe <em>para esta pessoa</em>: assim ninguém marca o
     * aviso de outra nem grava texto qualquer no banco.
     */
    public void mark(UUID userId, String key, NoticeAction action) {
        boolean known = states.existsById(new NotificationState.Key(userId, key))
                || current(context(userId)).stream().anyMatch(notice -> notice.key().equals(key));
        if (!known) {
            throw new ResourceNotFoundException("Aviso não encontrado.");
        }
        save(userId, List.of(key), action);
    }

    /** Marca como lidos todos os avisos que a lista mostra agora. */
    public void readAll(UUID userId) {
        List<String> unread = list(userId).items().stream()
                .filter(item -> !item.read())
                .map(NoticeResponse::key)
                .toList();
        save(userId, unread, NoticeAction.READ);
    }

    private void save(UUID userId, List<String> keys, NoticeAction action) {
        Instant now = clock.instant();
        transaction.executeWithoutResult(status -> {
            states.deleteOlderThan(userId, now.minus(KEEP_STATES));
            for (String key : keys) {
                NotificationState state = states.findById(new NotificationState.Key(userId, key))
                        .orElseGet(() -> new NotificationState(userId, key, false, now));
                state.mark(action, now);
                states.save(state);
            }
        });
    }

    private NoticeContext context(UUID userId) {
        ZoneId zone = zones.of(userId);
        Instant now = clock.instant();
        LocalDate today = now.atZone(zone).toLocalDate();
        return new NoticeContext(userId, zone, today, now, preferences.current(userId));
    }

    private List<Notice> current(NoticeContext context) {
        NotificationPreferences wanted = context.preferences();
        return sources.stream()
                .filter(source -> source.types().stream().anyMatch(wanted::wants))
                .flatMap(source -> source.find(context).stream())
                .filter(notice -> wanted.wants(notice.type()))
                .sorted(ORDER)
                .toList();
    }
}
