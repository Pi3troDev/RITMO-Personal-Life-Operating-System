package br.com.pietroalves.dev.ritmo.dream.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.dream.TestImages;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.awt.image.IndexColorModel;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.core.io.ByteArrayResource;

class DreamImageProcessorTest {

    private final DreamImageProcessor processor = new DreamImageProcessor();

    private BufferedImage process(byte[] file) {
        return TestImages.read(processor.process(new ByteArrayResource(file)));
    }

    private void assertRefused(byte[] file, String message) {
        assertThatThrownBy(() -> processor.process(new ByteArrayResource(file)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining(message);
    }

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.ISO_8859_1);
    }

    /** O nome da cor, tolerando a perda do JPEG. */
    private static char colorAt(BufferedImage image, int x, int y) {
        Color color = new Color(image.getRGB(x, y));
        boolean red = color.getRed() > 128;
        boolean green = color.getGreen() > 128;
        if (color.getBlue() > 128) {
            return 'B';
        }
        if (red && green) {
            return 'Y';
        }
        return red ? 'R' : 'G';
    }

    /** As quatro cores, na ordem: cima-esquerda, cima-direita, baixo-esquerda, baixo-direita. */
    private static String corners(BufferedImage image) {
        int left = image.getWidth() / 4;
        int top = image.getHeight() / 4;
        return "" + colorAt(image, left, top) + colorAt(image, 3 * left, top)
                + colorAt(image, left, 3 * top) + colorAt(image, 3 * left, 3 * top);
    }

    @Test
    void acceptsJpegAndPngAndAlwaysWritesAJpeg() {
        for (byte[] file : new byte[][] {
            TestImages.jpeg(TestImages.quadrants(64, 32)), TestImages.png(TestImages.quadrants(64, 32))
        }) {
            byte[] result = processor.process(new ByteArrayResource(file));
            assertThat(result).startsWith((byte) 0xFF, (byte) 0xD8, (byte) 0xFF);
            BufferedImage image = TestImages.read(result);
            assertThat(image.getWidth()).isEqualTo(64);
            assertThat(image.getHeight()).isEqualTo(32);
            assertThat(corners(image)).isEqualTo("RGBY");
        }
    }

    @ParameterizedTest
    @CsvSource({
        "1,RGBY,160,80", "2,GRYB,160,80", "3,YBGR,160,80", "4,BYRG,160,80",
        "5,RBGY,80,160", "6,BRYG,80,160", "7,YGBR,80,160", "8,GYRB,80,160"
    })
    void appliesTheExifOrientation(int orientation, String expected, int width, int height) {
        byte[] original = TestImages.jpeg(TestImages.quadrants(160, 80));
        ByteOrder order = orientation % 2 == 0 ? ByteOrder.LITTLE_ENDIAN : ByteOrder.BIG_ENDIAN;

        BufferedImage image = process(TestImages.withExif(original, orientation, order));

        assertThat(image.getWidth()).isEqualTo(width);
        assertThat(image.getHeight()).isEqualTo(height);
        assertThat(corners(image)).isEqualTo(expected);
    }

    @Test
    void appliesTheOrientationOfAPngToo() {
        byte[] original = TestImages.png(TestImages.quadrants(160, 80));

        BufferedImage image = process(TestImages.withExifChunk(original, 6));

        assertThat(image.getWidth()).isEqualTo(80);
        assertThat(corners(image)).isEqualTo("BRYG");
    }

    @Test
    void removesAllMetadata() {
        byte[] original = TestImages.withExif(
                TestImages.jpeg(TestImages.quadrants(64, 32)), 1, ByteOrder.BIG_ENDIAN);
        assertThat(new String(original, StandardCharsets.ISO_8859_1)).contains("Exif", TestImages.SECRET);

        byte[] result = processor.process(new ByteArrayResource(original));

        assertThat(new String(result, StandardCharsets.ISO_8859_1)).doesNotContain("Exif", "GPS", "http://ns.adobe");
    }

    @Test
    void shrinksTheLargestSideTo1600AndNeverEnlarges() {
        BufferedImage wide = process(TestImages.jpeg(TestImages.quadrants(4000, 1000)));
        assertThat(wide.getWidth()).isEqualTo(1600);
        assertThat(wide.getHeight()).isEqualTo(400);
        assertThat(corners(wide)).isEqualTo("RGBY");

        BufferedImage tall = process(TestImages.png(TestImages.quadrants(1000, 3200)));
        assertThat(tall.getWidth()).isEqualTo(500);
        assertThat(tall.getHeight()).isEqualTo(1600);

        BufferedImage small = process(TestImages.png(TestImages.quadrants(20, 10)));
        assertThat(small.getWidth()).isEqualTo(20);
    }

    @Test
    void readsVeryLargePhotosSkippingPixels() {
        assertThat(DreamImageProcessor.subsampling(4032, 3024)).isEqualTo(1);
        assertThat(DreamImageProcessor.subsampling(7000, 5000)).isEqualTo(2);
        BufferedImage source = new BufferedImage(6000, 4000, BufferedImage.TYPE_BYTE_BINARY);

        BufferedImage image = process(TestImages.png(source));

        assertThat(image.getWidth()).isEqualTo(1600);
        assertThat(image.getHeight()).isEqualTo(1067);
    }

    @Test
    void refusesImagesOver40MegapixelsBeforeDecodingThem() {
        BufferedImage large = new BufferedImage(6500, 6200, BufferedImage.TYPE_BYTE_BINARY);
        assertRefused(TestImages.png(large), "40 megapixels");
        // Só o cabeçalho, sem pixels: a recusa vem do tamanho declarado.
        assertRefused(TestImages.pngHeaderOnly(100_000, 100_000), "40 megapixels");
        assertRefused(TestImages.pngHeaderOnly(30_000, 2), "40 megapixels");
    }

    @Test
    void makesTransparencyWhite() {
        BufferedImage rgba = new BufferedImage(20, 20, BufferedImage.TYPE_INT_ARGB);
        assertThat(process(TestImages.png(rgba)).getRGB(10, 10)).isEqualTo(Color.WHITE.getRGB());

        byte[] map = {0, (byte) 255};
        IndexColorModel palette = new IndexColorModel(8, 2, map, map, map, 0);
        BufferedImage indexed = new BufferedImage(20, 20, BufferedImage.TYPE_BYTE_INDEXED, palette);
        assertThat(process(TestImages.png(indexed)).getRGB(10, 10)).isEqualTo(Color.WHITE.getRGB());
    }

    @Test
    void keepsTheTonesOfBlackAndWhitePhotos() {
        for (int type : new int[] {BufferedImage.TYPE_BYTE_GRAY, BufferedImage.TYPE_USHORT_GRAY}) {
            BufferedImage gray = new BufferedImage(32, 32, type);
            int half = type == BufferedImage.TYPE_BYTE_GRAY ? 128 : 128 * 257;
            for (int y = 0; y < 32; y++) {
                for (int x = 0; x < 32; x++) {
                    gray.getRaster().setSample(x, y, 0, half);
                }
            }

            Color result = new Color(process(TestImages.png(gray)).getRGB(16, 16));

            assertThat(result.getRed()).isBetween(126, 130);
            assertThat(result.getBlue()).isBetween(126, 130);
        }
    }

    @Test
    void refusesWhatIsNotAJpegOrPng() {
        assertRefused(new byte[0], "Envie um arquivo");
        assertRefused(ascii("<svg onload=alert(1)>"), "JPG ou PNG");
        assertRefused(ascii("GIF89a..........."), "JPG ou PNG");
        assertRefused(ascii("RIFF0000WEBPVP8 "), "JPG ou PNG");
        assertRefused(new byte[] {(byte) 0x89}, "JPG ou PNG");
    }

    @Test
    void refusesCorruptedFilesThatOnlyLookLikeImages() {
        assertRefused(ascii("\u0089PNG\r\n\u001a\nisto não é uma imagem"), "Não foi possível ler");
        assertRefused(ascii("ÿØÿà isto não é uma imagem"), "Não foi possível ler");
        byte[] png = TestImages.png(TestImages.quadrants(64, 64));
        assertRefused(Arrays.copyOf(png, png.length / 2), "Não foi possível ler");
    }

    @Test
    void refusesAJpegWithAbsurdlyManyScans() {
        byte[] jpeg = TestImages.jpeg(TestImages.quadrants(16, 16));
        byte[] flooded = Arrays.copyOf(jpeg, jpeg.length + 200);
        for (int i = jpeg.length; i < flooded.length; i += 2) {
            flooded[i] = (byte) 0xFF;
            flooded[i + 1] = (byte) 0xDA;
        }

        assertRefused(flooded, "Não foi possível ler");
    }

    @Test
    void refusesFilesOver8Megabytes() {
        byte[] huge = Arrays.copyOf(TestImages.png(TestImages.quadrants(16, 16)), DreamImageProcessor.MAX_BYTES + 1);

        assertRefused(huge, "8 MB");
    }

    @Test
    void aBrokenUploadStreamIsNotTheUsersFaultAndFreesTheTurn() {
        assertThatThrownBy(() -> processor.process(() -> {
                    throw new IOException("conexão caiu");
                }))
                .isInstanceOf(UncheckedIOException.class);

        // A vez foi devolvida: a próxima foto é tratada normalmente.
        InputStream ignored = InputStream.nullInputStream();
        assertThatThrownBy(() -> processor.process(() -> ignored)).isInstanceOf(InvalidRequestException.class);
    }
}
