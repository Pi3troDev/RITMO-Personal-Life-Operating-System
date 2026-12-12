package br.com.pietroalves.dev.ritmo.crypto;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/**
 * Cifra segredos antes de ir para o banco (AES-256-GCM).
 *
 * <p>Por quê: o token de uma integração dá acesso à conta da pessoa em outro serviço. Se alguém copiar o banco, sem a
 * chave (que vive só em variável de ambiente) o token não serve para nada.
 *
 * <p>GCM também detecta adulteração. Cada valor usa um IV aleatório novo, e o "AAD" (aqui, o id do
 * dono) amarra o texto cifrado a quem ele pertence: copiar o token de um usuário para a linha de outro
 * faz a decifragem falhar.
 */
@Component
public class TokenCipher {

    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final SecretKey key;

    public TokenCipher(EncryptionProperties properties) {
        this.key = properties.configured()
                ? new SecretKeySpec(Base64.getDecoder().decode(properties.key()), "AES")
                : null;
    }

    /**
     * @param plain texto a proteger
     * @param aad   dado público que amarra o resultado ao dono (ex.: id do usuário)
     * @return Base64 de {@code IV + texto cifrado + etiqueta de autenticação}
     */
    public String encrypt(String plain, String aad) {
        try {
            byte[] iv = new byte[IV_BYTES];
            RANDOM.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, requireKey(), new GCMParameterSpec(TAG_BITS, iv));
            cipher.updateAAD(aad.getBytes(StandardCharsets.UTF_8));
            byte[] encrypted = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
            byte[] out = new byte[iv.length + encrypted.length];
            System.arraycopy(iv, 0, out, 0, iv.length);
            System.arraycopy(encrypted, 0, out, iv.length, encrypted.length);
            return Base64.getEncoder().encodeToString(out);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Falha ao cifrar", e);
        }
    }

    /** Desfaz {@link #encrypt}; falha se o texto foi alterado ou se o {@code aad} for outro. */
    public String decrypt(String token, String aad) {
        try {
            byte[] in = Base64.getDecoder().decode(token);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, requireKey(), new GCMParameterSpec(TAG_BITS, in, 0, IV_BYTES));
            cipher.updateAAD(aad.getBytes(StandardCharsets.UTF_8));
            return new String(cipher.doFinal(in, IV_BYTES, in.length - IV_BYTES), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new IllegalStateException("Falha ao decifrar (dado adulterado ou chave diferente)", e);
        }
    }

    private SecretKey requireKey() {
        if (key == null) {
            throw new IllegalStateException("Chave de cifragem não configurada.");
        }
        return key;
    }
}
