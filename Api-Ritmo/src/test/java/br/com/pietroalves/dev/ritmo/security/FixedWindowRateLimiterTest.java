package br.com.pietroalves.dev.ritmo.security;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.clockAt;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.securityProperties;
import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.support.MutableClock;
import java.time.Duration;
import org.junit.jupiter.api.Test;

class FixedWindowRateLimiterTest {

    @Test
    void allowsUpToTheLimitThenBlocks() {
        var limiter = new FixedWindowRateLimiter(securityProperties(3), clockAt(NOW));

        assertThat(limiter.tryAcquire("ip|/login")).isTrue();
        assertThat(limiter.tryAcquire("ip|/login")).isTrue();
        assertThat(limiter.tryAcquire("ip|/login")).isTrue();
        assertThat(limiter.tryAcquire("ip|/login")).isFalse();
    }

    @Test
    void keysAreIndependent() {
        var limiter = new FixedWindowRateLimiter(securityProperties(1), clockAt(NOW));

        assertThat(limiter.tryAcquire("a")).isTrue();
        assertThat(limiter.tryAcquire("a")).isFalse();
        assertThat(limiter.tryAcquire("b")).isTrue();
    }

    @Test
    void windowResetsAfterItExpires() {
        var props = securityProperties(1);
        var first = new FixedWindowRateLimiter(props, clockAt(NOW));
        assertThat(first.tryAcquire("a")).isTrue();
        assertThat(first.tryAcquire("a")).isFalse();

        // Relógio mutável simples: avançamos o tempo trocando o Clock usado.
        var mutable = new MutableClock(NOW);
        var limiter = new FixedWindowRateLimiter(props, mutable);
        assertThat(limiter.tryAcquire("a")).isTrue();
        assertThat(limiter.tryAcquire("a")).isFalse();
        mutable.advance(Duration.ofMinutes(1));
        assertThat(limiter.tryAcquire("a")).isTrue();
    }

    @Test
    void reportsRetryAfterAsTheWindowSize() {
        assertThat(new FixedWindowRateLimiter(securityProperties(1), clockAt(NOW)).retryAfterSeconds())
                .isEqualTo(60);
    }
}
