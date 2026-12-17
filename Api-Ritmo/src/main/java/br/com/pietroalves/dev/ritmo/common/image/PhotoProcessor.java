package br.com.pietroalves.dev.ritmo.common.image;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.color.ColorSpace;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.awt.image.Raster;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Arrays;
import java.util.concurrent.Semaphore;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import org.springframework.core.io.InputStreamSource;
import org.springframework.stereotype.Component;

/**
 * Transforma o arquivo enviado em um JPEG novo: orientação aplicada, tamanho reduzido (1600 px por padrão) e
 * sem nenhum metadado (as fotos de celular levam, por exemplo, o GPS de onde foram tiradas). O arquivo
 * original nunca é guardado.
 *
 * <p>Cuidados com memória, porque a API encerra se faltar: o tamanho é conferido antes de decodificar,
 * fotos muito grandes são lidas pulando pixels e só uma imagem é tratada por vez. Nada é escrito em
 * arquivo temporário.
 */
@Component
public class PhotoProcessor {

    /** 8 MB. */
    static final int MAX_BYTES = 8 * 1024 * 1024;

    static final long MAX_PIXELS = 40_000_000L;

    /** Uma imagem muito comprida e fina cabe nos pixels, mas cada linha dela custa caro para ler. */
    static final int MAX_SIDE = 20_000;

    static final int MAX_OUTPUT_SIDE = 1600;

    /** Acima disto a leitura pula pixels. Uma foto comum de celular (12 MP) é lida inteira. */
    private static final long MAX_DECODED_PIXELS = 13_000_000L;

    /** Um JPEG progressivo normal tem cerca de dez passadas; centenas só servem para travar o servidor. */
    private static final int MAX_JPEG_SCANS = 64;

    private static final float QUALITY = 0.85f;

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};

    private final Semaphore turn = new Semaphore(1, true);

    /** Valida e regrava a imagem; recusa com 400 o que não for um JPEG ou PNG aceitável. */
    public byte[] process(InputStreamSource source) {
        return process(source, MAX_OUTPUT_SIDE);
    }

    /** Como {@link #process(InputStreamSource)}, mas reduzindo até {@code maxSide} pixels no maior lado. */
    public byte[] process(InputStreamSource source, int maxSide) {
        // A vez é pega antes de ler o arquivo: quem espera não ocupa memória.
        turn.acquireUninterruptibly();
        try {
            return convert(read(source), maxSide);
        } finally {
            turn.release();
        }
    }

    private static byte[] read(InputStreamSource source) {
        try (InputStream in = source.getInputStream()) {
            return in.readNBytes(MAX_BYTES + 1);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static byte[] convert(byte[] file, int maxSide) {
        if (file.length == 0) {
            throw new InvalidRequestException("Envie um arquivo de imagem.");
        }
        if (file.length > MAX_BYTES) {
            throw new InvalidRequestException("A foto pode ter no máximo 8 MB.");
        }
        BufferedImage decoded;
        int orientation;
        if (startsWith(file, JPEG)) {
            requireFewScans(file);
            decoded = decode(file, "jpeg");
            orientation = ExifOrientation.ofJpeg(file);
        } else if (startsWith(file, PNG)) {
            decoded = decode(file, "png");
            orientation = ExifOrientation.ofPng(file);
        } else {
            throw new InvalidRequestException("Formato não aceito. Use JPG ou PNG.");
        }
        return encode(orient(shrink(decoded, maxSide), orientation));
    }

    private static boolean startsWith(byte[] file, byte[] signature) {
        return file.length >= signature.length
                && Arrays.equals(file, 0, signature.length, signature, 0, signature.length);
    }

    private static void requireFewScans(byte[] file) {
        int scans = 0;
        for (int i = 0; i + 1 < file.length; i++) {
            if (file[i] == (byte) 0xFF && file[i + 1] == (byte) 0xDA) {
                scans++;
            }
        }
        if (scans > MAX_JPEG_SCANS) {
            throw unreadable();
        }
    }

    private static BufferedImage decode(byte[] file, String format) {
        ImageReader reader = ImageIO.getImageReadersByFormatName(format).next();
        try (ImageInputStream in = new MemoryCacheImageInputStream(new ByteArrayInputStream(file))) {
            // "true, true": leitura só para a frente e ignorando metadados (blocos de texto comprimidos
            // dentro de um PNG podem explodir de tamanho).
            reader.setInput(in, true, true);
            int width = reader.getWidth(0);
            int height = reader.getHeight(0);
            requireAcceptableSize(width, height);
            ImageReadParam param = reader.getDefaultReadParam();
            int step = subsampling(width, height);
            param.setSourceSubsampling(step, step, 0, 0);
            return reader.read(0, param);
        } catch (InvalidRequestException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            // O leitor do Java lança exceções variadas para arquivos corrompidos.
            throw unreadable();
        } finally {
            reader.dispose();
        }
    }

    private static InvalidRequestException unreadable() {
        return new InvalidRequestException("Não foi possível ler a imagem. O arquivo pode estar corrompido.");
    }

    private static void requireAcceptableSize(int width, int height) {
        if ((long) width * height > MAX_PIXELS || Math.max(width, height) > MAX_SIDE) {
            throw new InvalidRequestException("A imagem é grande demais. O limite é de 40 megapixels.");
        }
    }

    /** De quantos em quantos pixels ler para não passar de {@link #MAX_DECODED_PIXELS}. */
    static int subsampling(int width, int height) {
        int step = 1;
        while ((long) Math.ceilDiv(width, step) * Math.ceilDiv(height, step) > MAX_DECODED_PIXELS) {
            step++;
        }
        return step;
    }

    /** Reduz até o maior lado caber, e devolve sempre uma imagem RGB sobre fundo branco. */
    private static BufferedImage shrink(BufferedImage decoded, int maxSide) {
        BufferedImage current = decoded.getColorModel().getColorSpace().getType() == ColorSpace.TYPE_GRAY
                ? grayToRgb(decoded)
                : decoded;
        double factor = Math.min(1.0, (double) maxSide / Math.max(current.getWidth(), current.getHeight()));
        int width = (int) Math.max(1, Math.round(current.getWidth() * factor));
        int height = (int) Math.max(1, Math.round(current.getHeight() * factor));
        // Reduzir pela metade várias vezes preserva a nitidez melhor do que um salto só.
        while (current.getWidth() / 2 >= width && current.getHeight() / 2 >= height) {
            current = draw(current, current.getWidth() / 2, current.getHeight() / 2);
        }
        return draw(current, width, height);
    }

    private static BufferedImage draw(BufferedImage source, int width, int height) {
        BufferedImage target = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.setRenderingHint(
                    RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, width, height);
            graphics.drawImage(source, 0, 0, width, height, null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    /**
     * Copia os tons de cinza valor por valor. Deixar o Java converter trataria o cinza como "linear" e a
     * foto em preto e branco sairia bem mais clara.
     */
    private static BufferedImage grayToRgb(BufferedImage source) {
        int width = source.getWidth();
        Raster raster = source.getRaster();
        int max = (1 << source.getColorModel().getComponentSize(0)) - 1;
        boolean transparent = source.getColorModel().hasAlpha();
        BufferedImage target = new BufferedImage(width, source.getHeight(), BufferedImage.TYPE_INT_RGB);
        int[] gray = new int[width];
        int[] alpha = new int[width];
        int[] row = new int[width];
        Arrays.fill(alpha, max);
        for (int y = 0; y < source.getHeight(); y++) {
            raster.getSamples(0, y, width, 1, 0, gray);
            if (transparent) {
                raster.getSamples(0, y, width, 1, 1, alpha);
            }
            for (int x = 0; x < width; x++) {
                int opacity = alpha[x] * 255 / max;
                int value = (gray[x] * 255 / max * opacity + 255 * (255 - opacity)) / 255;
                row[x] = value << 16 | value << 8 | value;
            }
            target.setRGB(0, y, width, 1, row, 0, width);
        }
        return target;
    }

    /** Gira ou espelha conforme a orientação EXIF (1 a 8), já que o EXIF não vai junto no arquivo novo. */
    private static BufferedImage orient(BufferedImage image, int orientation) {
        if (orientation == 1) {
            return image;
        }
        int width = image.getWidth();
        int height = image.getHeight();
        AffineTransform transform = switch (orientation) {
            case 2 -> new AffineTransform(-1, 0, 0, 1, width, 0);
            case 3 -> new AffineTransform(-1, 0, 0, -1, width, height);
            case 4 -> new AffineTransform(1, 0, 0, -1, 0, height);
            case 5 -> new AffineTransform(0, 1, 1, 0, 0, 0);
            case 6 -> new AffineTransform(0, 1, -1, 0, height, 0);
            case 7 -> new AffineTransform(0, -1, -1, 0, height, width);
            default -> new AffineTransform(0, -1, 1, 0, 0, width);
        };
        boolean sideways = orientation >= 5;
        BufferedImage target = new BufferedImage(
                sideways ? height : width, sideways ? width : height, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.drawImage(image, transform, null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    /** Grava o JPEG sem repassar metadado algum do original. */
    private static byte[] encode(BufferedImage image) {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ImageOutputStream out = new MemoryCacheImageOutputStream(bytes)) {
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(QUALITY);
            writer.setOutput(out);
            writer.write(null, new IIOImage(image, null, null), param);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } finally {
            writer.dispose();
        }
        return bytes.toByteArray();
    }
}
