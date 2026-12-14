package br.com.pietroalves.dev.ritmo.auth.service;

import br.com.pietroalves.dev.ritmo.auth.model.RefreshToken;
import br.com.pietroalves.dev.ritmo.auth.repository.RefreshTokenRepository;
import br.com.pietroalves.dev.ritmo.common.AuthenticationFailedException;
import br.com.pietroalves.dev.ritmo.config.SecurityProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ciclo de vida dos refresh tokens.
 *
 * <ul>
 *   <li><b>Opaco e aleatório</b>: 256 bits de {@link SecureRandom}; não carrega dados.
 *   <li><b>Só o hash é salvo</b>: um vazamento do banco não entrega tokens utilizáveis.
 *   <li><b>Rotativo</b>: cada renovação invalida o token usado e entrega um novo.
 *   <li><b>Detecção de reuso</b>: apresentar um token já usado indica roubo; revogamos a família toda.
 * </ul>
 */
@Service
public class RefreshTokenService {

    private static final String INVALID = "Sessão inválida ou expirada. Entre novamente.";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository repository;
    private final SecurityProperties.Refresh config;
    private final Clock clock;

    public RefreshTokenService(RefreshTokenRepository repository, SecurityProperties properties, Clock clock) {
        this.repository = repository;
        this.config = properties.refresh();
        this.clock = clock;
    }

    /** Resultado de uma renovação: de quem é a sessão e o novo token (em texto puro, para o cookie). */
    public record Rotation(UUID userId, String newToken) {}

    /** Inicia uma sessão nova (login/cadastro) e devolve o token em texto puro. */
    @Transactional
    public String startSession(UUID userId) {
        return create(userId, UUID.randomUUID(), clock.instant());
    }

    /**
     * Troca um token válido por um novo. {@code noRollbackFor}: quando detectamos reuso, a revogação
     * da família precisa ser gravada mesmo com a exceção sendo lançada.
     */
    @Transactional(noRollbackFor = AuthenticationFailedException.class)
    public Rotation rotate(String rawToken) {
        Instant now = clock.instant();
        RefreshToken current = repository
                .findByTokenHash(hash(rawToken))
                .orElseThrow(() -> new AuthenticationFailedException(INVALID));
        if (current.getRevokedAt() != null || !current.getExpiresAt().isAfter(now)) {
            throw new AuthenticationFailedException(INVALID);
        }
        if (current.getUsedAt() != null) {
            repository.revokeFamily(current.getFamilyId(), now);
            throw new AuthenticationFailedException(INVALID);
        }
        current.markUsed(now);
        return new Rotation(current.getUserId(), create(current.getUserId(), current.getFamilyId(), now));
    }

    /** Encerra a sessão deste token (logout). Se o token não existir, não faz nada. */
    @Transactional
    public void revokeSession(String rawToken) {
        repository.findByTokenHash(hash(rawToken))
                .ifPresent(token -> repository.revokeFamily(token.getFamilyId(), clock.instant()));
    }

    /** Encerra todas as sessões do usuário (logout em todos os dispositivos, troca de senha). */
    @Transactional
    public void revokeAllSessions(UUID userId) {
        repository.revokeAllOfUser(userId, clock.instant());
    }

    /** Limpeza diária: apaga tokens vencidos há mais de um dia. */
    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void purgeExpired() {
        repository.deleteExpiredBefore(clock.instant().minus(Duration.ofDays(1)));
    }

    private String create(UUID userId, UUID familyId, Instant now) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        repository.save(new RefreshToken(userId, familyId, hash(raw), now, now.plus(config.ttl())));
        return raw;
    }

    private static String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }
}
