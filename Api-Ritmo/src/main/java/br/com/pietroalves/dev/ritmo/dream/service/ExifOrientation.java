package br.com.pietroalves.dev.ritmo.dream.service;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Lê só a orientação (etiqueta 0x0112) do bloco EXIF. Qualquer coisa inesperada vale 1 ("já está de
 * pé"): os dados vêm de fora, então todo deslocamento é conferido antes de ser lido.
 */
final class ExifOrientation {

    private static final int UPRIGHT = 1;
    private static final int ORIENTATION_TAG = 0x0112;
    private static final int APP1 = 0xE1;
    private static final int START_OF_SCAN = 0xDA;
    private static final byte[] EXIF_HEADER = {'E', 'x', 'i', 'f', 0, 0};
    private static final byte[] PNG_EXIF_CHUNK = "eXIf".getBytes(StandardCharsets.US_ASCII);

    private ExifOrientation() {}

    /** No JPEG o EXIF vem num segmento APP1, antes dos pixels. */
    static int ofJpeg(byte[] file) {
        int position = 2; // depois do marcador de início (FF D8)
        while (position + 4 <= file.length && file[position] == (byte) 0xFF) {
            int marker = file[position + 1] & 0xFF;
            if (marker == 0xFF) {
                position++; // byte de enchimento
                continue;
            }
            int length = (file[position + 2] & 0xFF) << 8 | file[position + 3] & 0xFF;
            if (marker == START_OF_SCAN || length < 2) {
                break;
            }
            int end = Math.min(position + 2 + length, file.length);
            if (marker == APP1 && matches(file, position + 4, end, EXIF_HEADER)) {
                return fromTiff(file, position + 4 + EXIF_HEADER.length, end);
            }
            position += 2 + length;
        }
        return UPRIGHT;
    }

    /** No PNG o EXIF, quando existe, é um bloco "eXIf". */
    static int ofPng(byte[] file) {
        int position = 8; // depois da assinatura
        while (position + 8 <= file.length) {
            int length = ByteBuffer.wrap(file, position, 4).getInt();
            int data = position + 8;
            if (length < 0 || length > file.length - data) {
                break;
            }
            if (matches(file, position + 4, data, PNG_EXIF_CHUNK)) {
                return fromTiff(file, data, data + length);
            }
            position = data + length + 4; // 4 bytes de verificação (CRC)
        }
        return UPRIGHT;
    }

    private static boolean matches(byte[] file, int offset, int end, byte[] expected) {
        return offset + expected.length <= end
                && Arrays.equals(file, offset, offset + expected.length, expected, 0, expected.length);
    }

    private static int fromTiff(byte[] file, int start, int end) {
        ByteBuffer tiff = ByteBuffer.wrap(file, start, end - start).slice();
        if (tiff.limit() < 8 || tiff.get(0) != tiff.get(1) || tiff.get(0) != 'I' && tiff.get(0) != 'M') {
            return UPRIGHT;
        }
        tiff.order(tiff.get(0) == 'I' ? ByteOrder.LITTLE_ENDIAN : ByteOrder.BIG_ENDIAN);
        long directory = Integer.toUnsignedLong(tiff.getInt(4));
        if (directory + 2 > tiff.limit()) {
            return UPRIGHT;
        }
        int entries = Short.toUnsignedInt(tiff.getShort((int) directory));
        for (int i = 0; i < entries; i++) {
            long entry = directory + 2 + 12L * i;
            if (entry + 12 > tiff.limit()) {
                break;
            }
            if (Short.toUnsignedInt(tiff.getShort((int) entry)) == ORIENTATION_TAG) {
                int value = Short.toUnsignedInt(tiff.getShort((int) entry + 8));
                return value >= 1 && value <= 8 ? value : UPRIGHT;
            }
        }
        return UPRIGHT;
    }
}
