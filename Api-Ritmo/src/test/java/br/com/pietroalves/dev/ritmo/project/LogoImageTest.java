package br.com.pietroalves.dev.ritmo.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class LogoImageTest {

    static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 1, 2, 3};

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.ISO_8859_1);
    }

    @Test
    void recognizesTheThreeAcceptedFormatsByTheirContent() {
        assertThat(LogoImage.of(PNG).contentType()).isEqualTo("image/png");
        assertThat(LogoImage.of(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0}).contentType())
                .isEqualTo("image/jpeg");
        assertThat(LogoImage.of(ascii("RIFF0000WEBPVP8 ")).contentType()).isEqualTo("image/webp");
    }

    @Test
    void refusesSvgHtmlAndOtherContentEvenIfRenamed() {
        assertThatThrownBy(() -> LogoImage.of(ascii("<svg xmlns='x'><script>alert(1)</script></svg>")))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("PNG");
        assertThatThrownBy(() -> LogoImage.of(ascii("<html></html>"))).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> LogoImage.of(ascii("RIFF0000WAVEfmt "))).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> LogoImage.of(ascii("GIF89a"))).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> LogoImage.of(new byte[] {(byte) 0x89})).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void refusesEmptyAndOversizedFiles() {
        assertThatThrownBy(() -> LogoImage.of(new byte[0])).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> LogoImage.of(null)).isInstanceOf(InvalidRequestException.class);
        byte[] huge = new byte[LogoImage.MAX_BYTES + 1];
        System.arraycopy(PNG, 0, huge, 0, PNG.length);
        assertThatThrownBy(() -> LogoImage.of(huge))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("1 MB");
    }

    @Test
    void theBytesCannotBeChangedFromOutside() {
        byte[] original = PNG.clone();
        LogoImage image = LogoImage.of(original);

        original[0] = 0;
        image.data()[1] = 0;

        assertThat(image.data()).isEqualTo(PNG);
    }
}
