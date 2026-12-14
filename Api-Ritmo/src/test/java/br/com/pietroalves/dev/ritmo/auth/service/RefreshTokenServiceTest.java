package br.com.pietroalves.dev.ritmo.auth.service;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.clockAt;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.securityProperties;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.auth.model.RefreshToken;
import br.com.pietroalves.dev.ritmo.auth.repository.RefreshTokenRepository;
import br.com.pietroalves.dev.ritmo.common.AuthenticationFailedException;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    RefreshTokenRepository repository;

    private RefreshTokenService service;
    private final UUID userId = UUID.randomUUID();
    private final UUID familyId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        service = new RefreshTokenService(repository, securityProperties(10), clockAt(NOW));
    }

    private RefreshToken stored(Duration validFor) {
        return new RefreshToken(userId, familyId, "hash", NOW.minusSeconds(60), NOW.plus(validFor));
    }

    @Test
    void startSessionStoresOnlyTheHashOfARandomToken() {
        String raw = service.startSession(userId);

        ArgumentCaptor<RefreshToken> saved = ArgumentCaptor.forClass(RefreshToken.class);
        verify(repository).save(saved.capture());
        assertThat(raw).hasSizeGreaterThanOrEqualTo(40);
        assertThat(saved.getValue().getTokenHash()).hasSize(64).isNotEqualTo(raw);
        assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(14)));
    }

    @Test
    void tokensAreDifferentEveryTime() {
        assertThat(service.startSession(userId)).isNotEqualTo(service.startSession(userId));
    }

    @Test
    void rotateMarksTheOldTokenUsedAndKeepsTheFamily() {
        RefreshToken current = stored(Duration.ofDays(1));
        when(repository.findByTokenHash(any())).thenReturn(Optional.of(current));

        RefreshTokenService.Rotation rotation = service.rotate("raw");

        assertThat(current.getUsedAt()).isEqualTo(NOW);
        assertThat(rotation.userId()).isEqualTo(userId);
        ArgumentCaptor<RefreshToken> next = ArgumentCaptor.forClass(RefreshToken.class);
        verify(repository).save(next.capture());
        assertThat(next.getValue().getFamilyId()).isEqualTo(familyId);
    }

    @Test
    void rotateRejectsUnknownAndExpiredTokens() {
        when(repository.findByTokenHash(any())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.rotate("desconhecido")).isInstanceOf(AuthenticationFailedException.class);

        when(repository.findByTokenHash(any())).thenReturn(Optional.of(stored(Duration.ofSeconds(-1))));
        assertThatThrownBy(() -> service.rotate("vencido")).isInstanceOf(AuthenticationFailedException.class);
    }

    @Test
    void reuseOfAUsedTokenRevokesTheWholeFamily() {
        RefreshToken used = stored(Duration.ofDays(1));
        used.markUsed(NOW.minusSeconds(10));
        when(repository.findByTokenHash(any())).thenReturn(Optional.of(used));

        assertThatThrownBy(() -> service.rotate("roubado")).isInstanceOf(AuthenticationFailedException.class);

        verify(repository).revokeFamily(familyId, NOW);
        verify(repository, never()).save(any());
    }

    @Test
    void revokeSessionRevokesTheFamilyOfAKnownToken() {
        when(repository.findByTokenHash(any())).thenReturn(Optional.of(stored(Duration.ofDays(1))));

        service.revokeSession("raw");

        verify(repository).revokeFamily(familyId, NOW);
    }

    @Test
    void revokeSessionIgnoresUnknownTokens() {
        when(repository.findByTokenHash(any())).thenReturn(Optional.empty());

        service.revokeSession("raw");

        verify(repository, never()).revokeFamily(any(), any());
    }

    @Test
    void purgeDeletesTokensExpiredForMoreThanADay() {
        service.purgeExpired();

        verify(repository).deleteExpiredBefore(NOW.minus(Duration.ofDays(1)));
    }
}
