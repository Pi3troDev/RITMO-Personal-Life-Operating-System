package br.com.pietroalves.dev.ritmo.google;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class TokenCipherTest {

    private final TokenCipher cipher = new TokenCipher(GoogleTestSupport.configured());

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
    }

    @Test
    void rejectsGarbageInput() {
        assertThatThrownBy(() -> cipher.decrypt("isto não é base64 válido!!", "u"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void failsClearlyWhenTheIntegrationIsNotConfigured() {
        TokenCipher unconfigured = new TokenCipher(GoogleTestSupport.notConfigured());

        assertThatThrownBy(() -> unconfigured.encrypt("x", "u"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("não configurada");
    }
}
