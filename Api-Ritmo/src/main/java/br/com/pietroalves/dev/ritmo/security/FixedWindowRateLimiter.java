package br.com.pietroalves.dev.ritmo.security;

import br.com.pietroalves.dev.ritmo.config.SecurityProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.stereotype.Component;

/**
 * Limitador por "janela fixa": até N tentativas por chave dentro de cada janela de tempo.
 * Guarda tudo em memória (suficiente para uma instância; com várias instâncias, troque por Redis).
 */
@Component
public class FixedWindowRateLimiter implements RateLimiter {

    /** Teto de chaves guardadas, para um atacante não encher a memória com IPs falsos. */
    private static final int MAX_TRACKED_KEYS = 50_000;

    private record Window(Instant start, AtomicInteger count) {}

    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();
    private final int maxRequests;
    private final Duration windowSize;
    private final Clock clock;

    public FixedWindowRateLimiter(SecurityProperties properties, Clock clock) {
        this.maxRequests = properties.rateLimit().authRequests();
        this.windowSize = properties.rateLimit().window();
        this.clock = clock;
    }

    @Override
    public boolean tryAcquire(String key) {
        Instant now = clock.instant();
        if (windows.size() > MAX_TRACKED_KEYS) {
            windows.values().removeIf(w -> expired(w, now));
        }
        Window window = windows.compute(key, (k, current) ->
                current == null || expired(current, now) ? new Window(now, new AtomicInteger(0)) : current);
        return window.count().incrementAndGet() <= maxRequests;
    }

    @Override
    public long retryAfterSeconds() {
        return windowSize.toSeconds();
    }

    private boolean expired(Window window, Instant now) {
        return !window.start().plus(windowSize).isAfter(now);
    }
}
