package br.com.pietroalves.dev.ritmo.project;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.util.Arrays;

/**
 * Uma imagem de logo já validada. O tipo é descoberto pelos primeiros bytes do arquivo ("assinatura"),
 * nunca pelo nome ou pelo tipo que o navegador declarou. SVG não é aceito porque pode conter script.
 *
 * @param contentType {@code image/png}, {@code image/jpeg} ou {@code image/webp}
 * @param data        os bytes da imagem
 */
public record LogoImage(String contentType, byte[] data) {

    /** 1 MB. */
    static final int MAX_BYTES = 1024 * 1024;

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] RIFF = {'R', 'I', 'F', 'F'};
    private static final byte[] WEBP = {'W', 'E', 'B', 'P'};

    public LogoImage {
        data = data.clone();
    }

    @Override
    public byte[] data() {
        return data.clone();
    }

    /** Valida o arquivo enviado. */
    static LogoImage of(byte[] file) {
        if (file == null || file.length == 0) {
            throw new InvalidRequestException("Envie um arquivo de imagem.");
        }
        if (file.length > MAX_BYTES) {
            throw new InvalidRequestException("O logo pode ter no máximo 1 MB.");
        }
        if (matches(file, 0, PNG)) {
            return new LogoImage("image/png", file);
        }
        if (matches(file, 0, JPEG)) {
            return new LogoImage("image/jpeg", file);
        }
        if (matches(file, 0, RIFF) && matches(file, 8, WEBP)) {
            return new LogoImage("image/webp", file);
        }
        throw new InvalidRequestException("Formato não aceito. Use PNG, JPG ou WebP.");
    }

    private static boolean matches(byte[] file, int offset, byte[] signature) {
        return file.length >= offset + signature.length
                && Arrays.equals(file, offset, offset + signature.length, signature, 0, signature.length);
    }
}
