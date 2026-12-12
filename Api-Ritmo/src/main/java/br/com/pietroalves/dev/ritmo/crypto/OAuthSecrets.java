package br.com.pietroalves.dev.ritmo.crypto;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/** Valores aleatórios e resumos usados nos fluxos OAuth ({@code state} e PKCE). */
public final class OAuthSecrets {

    private static final SecureRandom RANDOM = new SecureRandom();

    private OAuthSecrets() {}

    /** Texto aleatório seguro para URL, com {@code bytes} bytes de entropia. */
    public static String randomToken(int bytes) {
        byte[] raw = new byte[bytes];
        RANDOM.nextBytes(raw);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
    }

    /** SHA-256 em hexadecimal: é o que guardamos do {@code state}, nunca o valor. */
    public static String sha256Hex(String value) {
        return HexFormat.of().formatHex(sha256(value));
    }

    /** O "code_challenge" do PKCE (método S256). */
    public static String pkceChallenge(String verifier) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(sha256(verifier));
    }

    private static byte[] sha256(String value) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }
}
