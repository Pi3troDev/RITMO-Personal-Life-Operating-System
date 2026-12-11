package br.com.pietroalves.dev.ritmo.security;

import br.com.pietroalves.dev.ritmo.config.SecurityProperties;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSSigner;
import com.nimbusds.jose.JWSVerifier;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Cria e valida o token de acesso (JWT assinado com HMAC-SHA256).
 *
 * <p>Validação estrita: só aceitamos HS256 (bloqueia o ataque "alg=none"), conferimos assinatura,
 * emissor, tipo do token e validade. Qualquer problema vira simplesmente "token inválido".
 */
@Service
public final class JwtService {

    private static final String TYPE_CLAIM = "typ";
    private static final String ACCESS_TYPE = "access";

    private final SecurityProperties.Jwt config;
    private final Clock clock;
    private final JWSSigner signer;
    private final JWSVerifier verifier;

    public JwtService(SecurityProperties properties, Clock clock) {
        this.config = properties.jwt();
        this.clock = clock;
        byte[] secret = config.secret().getBytes(StandardCharsets.UTF_8);
        try {
            this.signer = new MACSigner(secret);
            this.verifier = new MACVerifier(secret);
        } catch (JOSEException e) {
            throw new IllegalStateException("Segredo do JWT inválido", e);
        }
    }

    /** Um token de acesso e quanto tempo ele vale. */
    public record AccessToken(String value, long expiresInSeconds) {}

    /** Emite um token de acesso para o usuário. */
    public AccessToken issue(UUID userId) {
        Instant now = clock.instant();
        Instant expiresAt = now.plus(config.accessTtl());
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(userId.toString())
                .issuer(config.issuer())
                .issueTime(Date.from(now))
                .expirationTime(Date.from(expiresAt))
                .jwtID(UUID.randomUUID().toString())
                .claim(TYPE_CLAIM, ACCESS_TYPE)
                .build();
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        try {
            jwt.sign(signer);
        } catch (JOSEException e) {
            throw new IllegalStateException("Falha ao assinar o token", e);
        }
        return new AccessToken(jwt.serialize(), config.accessTtl().toSeconds());
    }

    /** Devolve o id do usuário se o token for válido; vazio em qualquer outro caso. */
    public Optional<UUID> validate(String token) {
        try {
            SignedJWT jwt = SignedJWT.parse(token);
            if (!JWSAlgorithm.HS256.equals(jwt.getHeader().getAlgorithm()) || !jwt.verify(verifier)) {
                return Optional.empty();
            }
            JWTClaimsSet claims = jwt.getJWTClaimsSet();
            String subject = claims.getSubject();
            Date expiration = claims.getExpirationTime();
            boolean valid = config.issuer().equals(claims.getIssuer())
                    && ACCESS_TYPE.equals(claims.getStringClaim(TYPE_CLAIM))
                    && subject != null
                    && expiration != null
                    && expiration.toInstant().isAfter(clock.instant());
            return valid ? Optional.of(UUID.fromString(subject)) : Optional.empty();
        } catch (ParseException | JOSEException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
