package br.com.pietroalves.dev.ritmo.support;

import br.com.pietroalves.dev.ritmo.config.SecurityProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

/** Objetos prontos para os testes unitários (sem subir o Spring). */
public final class TestFixtures {

    public static final Instant NOW = Instant.parse("2026-12-11T12:00:00Z");

    private TestFixtures() {}

    public static Clock clockAt(Instant instant) {
        return Clock.fixed(instant, ZoneOffset.UTC);
    }

    public static SecurityProperties securityProperties(int authRequests) {
        return new SecurityProperties(
                new SecurityProperties.Jwt(
                        "unit-test-secret-0123456789abcdef0123456789", "ritmo-test", Duration.ofMinutes(15)),
                new SecurityProperties.Refresh(Duration.ofDays(14), false, "ritmo_refresh"),
                new SecurityProperties.Cors(List.of("http://localhost:5173")),
                new SecurityProperties.RateLimit(authRequests, Duration.ofMinutes(1)),
                4);
    }
}
