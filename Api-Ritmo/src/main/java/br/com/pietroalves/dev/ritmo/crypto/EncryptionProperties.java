package br.com.pietroalves.dev.ritmo.crypto;

import java.util.Base64;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Chave que cifra, no banco, os tokens das integrações (Google, GitHub). Prefixo {@code ritmo.encryption}.
 *
 * @param key chave AES-256 em Base64 (32 bytes); vazia quando nenhuma integração é usada
 */
@ConfigurationProperties(prefix = "ritmo.encryption")
public record EncryptionProperties(@DefaultValue("") String key) {

    private static final int KEY_BYTES = 32;
    private static final String HELP = "RITMO_ENCRYPTION_KEY inválida: precisa ser Base64 de 32 bytes. "
            + "Gere com: openssl rand -base64 32";

    public EncryptionProperties {
        if (!key.isBlank() && decodedLength(key) != KEY_BYTES) {
            throw new IllegalArgumentException(HELP);
        }
    }

    public boolean configured() {
        return !key.isBlank();
    }

    /** Exige a chave quando uma integração foi ligada. */
    public void requireFor(String integration) {
        if (!configured()) {
            throw new IllegalArgumentException(
                    "A integração com " + integration + " exige RITMO_ENCRYPTION_KEY (openssl rand -base64 32).");
        }
    }

    private static int decodedLength(String base64) {
        try {
            return Base64.getDecoder().decode(base64).length;
        } catch (IllegalArgumentException invalidBase64) {
            return -1;
        }
    }

    @Override
    public String toString() {
        return "EncryptionProperties[configured=" + configured() + "]"; // nunca imprime a chave
    }
}
