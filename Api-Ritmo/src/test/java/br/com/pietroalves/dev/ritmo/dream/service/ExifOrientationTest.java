package br.com.pietroalves.dev.ritmo.dream.service;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.dream.TestImages;
import java.nio.ByteOrder;
import java.util.Arrays;
import org.junit.jupiter.api.Test;

/** O EXIF vem de fora: nada nele pode derrubar a leitura. */
class ExifOrientationTest {

    private static final byte[] JPEG = TestImages.withExif(
            TestImages.jpeg(TestImages.quadrants(16, 16)), 6, ByteOrder.BIG_ENDIAN);

    /** Onde começa o bloco TIFF: FF D8, FF E1, tamanho (2) e "Exif\0\0" (6). */
    private static final int TIFF = 12;

    private static int changed(int position, int... values) {
        byte[] copy = JPEG.clone();
        for (int i = 0; i < values.length; i++) {
            copy[position + i] = (byte) values[i];
        }
        return ExifOrientation.ofJpeg(copy);
    }

    @Test
    void findsTheOrientation() {
        assertThat(ExifOrientation.ofJpeg(JPEG)).isEqualTo(6);
    }

    @Test
    void anythingUnexpectedCountsAsUpright() {
        assertThat(changed(TIFF, 'X', 'X')).as("ordem dos bytes").isEqualTo(1);
        assertThat(changed(TIFF + 1, 'I')).as("ordem pela metade").isEqualTo(1);
        assertThat(changed(TIFF + 4, 0x7F, 0xFF, 0xFF, 0xFF)).as("diretório fora do bloco").isEqualTo(1);
        assertThat(changed(TIFF + 8, 0, 0)).as("sem etiquetas").isEqualTo(1);
        assertThat(changed(TIFF + 31, 9)).as("orientação inexistente").isEqualTo(1);
        assertThat(changed(4, 0, 0)).as("segmento sem tamanho").isEqualTo(1);
    }

    @Test
    void truncatedFilesNeverThrow() {
        for (int length = 2; length < 80; length++) {
            assertThat(ExifOrientation.ofJpeg(Arrays.copyOf(JPEG, length))).isIn(1, 6);
        }
        byte[] png = TestImages.withExifChunk(TestImages.png(TestImages.quadrants(16, 16)), 3);
        assertThat(ExifOrientation.ofPng(png)).isEqualTo(3);
        for (int length = 8; length < 100; length++) {
            assertThat(ExifOrientation.ofPng(Arrays.copyOf(png, length))).isIn(1, 3);
        }
    }

    @Test
    void skipsFillBytesBeforeAMarker() {
        byte[] padded = new byte[JPEG.length + 1];
        System.arraycopy(JPEG, 0, padded, 0, 2);
        padded[2] = (byte) 0xFF;
        System.arraycopy(JPEG, 2, padded, 3, JPEG.length - 2);

        assertThat(ExifOrientation.ofJpeg(padded)).isEqualTo(6);
    }
}
