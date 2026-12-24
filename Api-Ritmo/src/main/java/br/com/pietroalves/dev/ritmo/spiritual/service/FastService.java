package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.FastResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.FastUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.model.Fast;
import br.com.pietroalves.dev.ritmo.spiritual.repository.FastRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registro de jejuns. O sistema só anota o que a pessoa informa: não sugere, não mede contra meta e
 * não incentiva duração. Há no máximo um jejum em andamento.
 */
@Service
public class FastService {

    static final int MAX_PER_USER = 1000;
    /** Folga para o relógio do aparelho estar um pouco adiantado. */
    static final Duration CLOCK_SKEW = Duration.ofMinutes(5);

    private static final Instant FIRST_INSTANT = Instant.parse("2000-01-01T00:00:00Z");

    private final FastRepository fasts;
    private final Clock clock;

    public FastService(FastRepository fasts, Clock clock) {
        this.fasts = fasts;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<FastResponse> list(UUID userId) {
        return fasts.findByUserIdOrderByStartedAtDesc(userId).stream()
                .map(FastResponse::from)
                .toList();
    }

    @Transactional
    public FastResponse create(UUID userId, FastUpsertRequest request) {
        if (fasts.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " registros. Apague alguns para continuar.");
        }
        Fast fast = new Fast(userId);
        apply(userId, fast, request, Objects.requireNonNullElseGet(request.startedAt(), this::now));
        return FastResponse.from(fasts.saveAndFlush(fast));
    }

    @Transactional
    public FastResponse update(UUID userId, UUID id, FastUpsertRequest request) {
        Fast fast = require(userId, id);
        apply(userId, fast, request, Objects.requireNonNullElse(request.startedAt(), fast.getStartedAt()));
        return FastResponse.from(fast);
    }

    /** Encerra agora, pelo relógio do servidor. */
    @Transactional
    public FastResponse end(UUID userId, UUID id) {
        Fast fast = require(userId, id);
        if (!fast.isOngoing()) {
            throw new ConflictException("Este jejum já foi encerrado.");
        }
        Instant now = now();
        fast.end(now.isBefore(fast.getStartedAt()) ? fast.getStartedAt() : now);
        return FastResponse.from(fast);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        fasts.delete(require(userId, id));
    }

    private void apply(UUID userId, Fast fast, FastUpsertRequest request, Instant start) {
        Instant end = request.endedAt();
        Instant latest = now().plus(CLOCK_SKEW);
        if (start.isBefore(FIRST_INSTANT) || start.isAfter(latest) || end != null && end.isAfter(latest)) {
            throw new InvalidRequestException("Use um horário entre 2000 e agora.");
        }
        if (end != null && end.isBefore(start)) {
            throw new InvalidRequestException("O fim precisa ser depois do início.");
        }
        if (end == null) {
            fasts.findByUserIdAndEndedAtIsNull(userId)
                    .filter(other -> !other.getId().equals(fast.getId()))
                    .ifPresent(other -> {
                        throw new ConflictException("Já há um jejum em andamento. Encerre-o antes.");
                    });
        }
        fast.change(
                request.type().strip(), start, end, Texts.clean(request.purpose()), Texts.clean(request.notes()));
    }

    private Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.SECONDS);
    }

    private Fast require(UUID userId, UUID id) {
        return fasts.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Jejum não encontrado."));
    }
}
