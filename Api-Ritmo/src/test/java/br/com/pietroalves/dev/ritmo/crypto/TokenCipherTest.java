package br.com.pietroalves.dev.ritmo.crypto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class TokenCipherTest {

    /** Base64 de 32 bytes ("0123456789abcdef0123456789abcdef"). Só para testes. */
    private static final String KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    private final TokenCipher cipher = new TokenCipher(new EncryptionProperties(KEY));

    @Test
    void roundTripsAndNeverStoresPlainText() {
        String encrypted = cipher.encrypt("1//refresh-token-secreto", "user-1");

        assertThat(encrypted).doesNotContain("refresh-token-secreto");
        assertThat(cipher.decrypt(encrypted, "user-1")).isEqualTo("1//refresh-token-secreto");
    }

    @Test
    void theSameTextEncryptsDifferentlyEveryTime() {
        // IV aleatório: dois textos iguais não podem gerar o mesmo valor no banco.
        assertThat(cipher.encrypt("igual", "u")).isNotEqualTo(cipher.encrypt("igual", "u"));
    }

    @Test
    void aTokenCopiedToAnotherUserCannotBeDecrypted() {
        String ofUserOne = cipher.encrypt("segredo", "user-1");

        assertThatThrownBy(() -> cipher.decrypt(ofUserOne, "user-2")).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void detectsTampering() {
        byte[] raw = Base64.getDecoder().decode(cipher.encrypt("segredo", "u"));
        raw[raw.length - 1] ^= 1; // vira um bit
        String tampered = Base64.getEncoder().encodeToString(raw);

        assertThatThrownBy(() -> cipher.decrypt(tampered, "u")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> cipher.decrypt("isto não é base64 válido!!", "u"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void failsClearlyWithoutAKey() {
        TokenCipher withoutKey = new TokenCipher(new EncryptionProperties(""));

        assertThatThrownBy(() -> withoutKey.encrypt("x", "u"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("não configurada");
    }

    @Test
    void theKeyMustBe32BytesOfBase64() {
        assertThatThrownBy(() -> new EncryptionProperties("curta")).isInstanceOf(IllegalArgumentException.class);
        // 16 bytes em Base64 válido, mas pequeno demais para AES-256.
        assertThatThrownBy(() -> new EncryptionProperties("MDEyMzQ1Njc4OWFiY2RlZg=="))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("32 bytes");
        assertThatThrownBy(() -> new EncryptionProperties("").requireFor("o GitHub"))
                .hasMessageContaining("RITMO_ENCRYPTION_KEY");
        assertThat(new EncryptionProperties(KEY).toString()).doesNotContain(KEY);
    }
}
