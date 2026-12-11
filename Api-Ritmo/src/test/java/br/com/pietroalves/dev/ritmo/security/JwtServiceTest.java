package br.com.pietroalves.dev.ritmo.security;

import static br.com.pietroalves.dev.ritmo.support.TestFixtures.NOW;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.clockAt;
import static br.com.pietroalves.dev.ritmo.support.TestFixtures.securityProperties;
import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.config.SecurityProperties;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Date;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private final SecurityProperties properties = securityProperties(10);
    private final JwtService service = new JwtService(properties, clockAt(NOW));
    private final UUID userId = UUID.randomUUID();

    @Test
    void validatesATokenItIssued() {
        JwtService.AccessToken token = service.issue(userId);

        assertThat(token.expiresInSeconds()).isEqualTo(900);
        assertThat(service.validate(token.value())).contains(userId);
    }

    @Test
    void rejectsAnExpiredToken() {
        String token = service.issue(userId).value();
        JwtService later = new JwtService(properties, clockAt(NOW.plus(Duration.ofMinutes(16))));

        assertThat(later.validate(token)).isEmpty();
    }

    @Test
    void rejectsATokenSignedWithAnotherSecret() throws Exception {
        String forged = sign("another-secret-0123456789abcdef0123456789", properties.jwt().issuer(), "access");

        assertThat(service.validate(forged)).isEmpty();
    }

    @Test
    void rejectsAWrongIssuer() throws Exception {
        String token = sign(properties.jwt().secret(), "someone-else", "access");

        assertThat(service.validate(token)).isEmpty();
    }

    @Test
    void rejectsAWrongTokenType() throws Exception {
        String token = sign(properties.jwt().secret(), properties.jwt().issuer(), "refresh");

        assertThat(service.validate(token)).isEmpty();
    }

    @Test
    void rejectsATokenWithAlgNone() {
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(userId.toString())
                .issuer(properties.jwt().issuer())
                .claim("typ", "access")
                .expirationTime(Date.from(NOW.plus(Duration.ofHours(1))))
                .build();

        assertThat(service.validate(new PlainJWT(claims).serialize())).isEmpty();
    }

    @Test
    void rejectsATamperedPayload() {
        String token = service.issue(userId).value();
        String[] parts = token.split("\\.");
        String tampered = parts[0] + "." + parts[1] + "A." + parts[2];

        assertThat(service.validate(tampered)).isEmpty();
    }

    @Test
    void rejectsGarbage() {
        assertThat(service.validate("")).isEmpty();
        assertThat(service.validate("nao-e-um-jwt")).isEmpty();
        assertThat(service.validate("a.b.c")).isEmpty();
    }

    @Test
    void validatorAcceptsOnlyItsOwnSignature() throws Exception {
        SignedJWT jwt = SignedJWT.parse(service.issue(userId).value());

        assertThat(jwt.verify(new MACVerifier(properties.jwt().secret().getBytes(StandardCharsets.UTF_8)))).isTrue();
    }

    private String sign(String secret, String issuer, String type) throws Exception {
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(userId.toString())
                .issuer(issuer)
                .claim("typ", type)
                .expirationTime(Date.from(NOW.plus(Duration.ofHours(1))))
                .build();
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        jwt.sign(new MACSigner(secret.getBytes(StandardCharsets.UTF_8)));
        return jwt.serialize();
    }
}
