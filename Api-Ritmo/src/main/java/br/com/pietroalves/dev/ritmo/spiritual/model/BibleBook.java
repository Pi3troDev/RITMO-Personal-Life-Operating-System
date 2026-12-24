package br.com.pietroalves.dev.ritmo.spiritual.model;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * Os 66 livros (código USFM e número de capítulos), na ordem. É o mesmo catálogo do
 * {@code packages/shared}; um teste confere os dois.
 */
public enum BibleBook {
    GEN("GEN", 50),
    EXO("EXO", 40),
    LEV("LEV", 27),
    NUM("NUM", 36),
    DEU("DEU", 34),
    JOS("JOS", 24),
    JDG("JDG", 21),
    RUT("RUT", 4),
    B1SA("1SA", 31),
    B2SA("2SA", 24),
    B1KI("1KI", 22),
    B2KI("2KI", 25),
    B1CH("1CH", 29),
    B2CH("2CH", 36),
    EZR("EZR", 10),
    NEH("NEH", 13),
    EST("EST", 10),
    JOB("JOB", 42),
    PSA("PSA", 150),
    PRO("PRO", 31),
    ECC("ECC", 12),
    SNG("SNG", 8),
    ISA("ISA", 66),
    JER("JER", 52),
    LAM("LAM", 5),
    EZK("EZK", 48),
    DAN("DAN", 12),
    HOS("HOS", 14),
    JOL("JOL", 3),
    AMO("AMO", 9),
    OBA("OBA", 1),
    JON("JON", 4),
    MIC("MIC", 7),
    NAM("NAM", 3),
    HAB("HAB", 3),
    ZEP("ZEP", 3),
    HAG("HAG", 2),
    ZEC("ZEC", 14),
    MAL("MAL", 4),
    MAT("MAT", 28),
    MRK("MRK", 16),
    LUK("LUK", 24),
    JHN("JHN", 21),
    ACT("ACT", 28),
    ROM("ROM", 16),
    B1CO("1CO", 16),
    B2CO("2CO", 13),
    GAL("GAL", 6),
    EPH("EPH", 6),
    PHP("PHP", 4),
    COL("COL", 4),
    B1TH("1TH", 5),
    B2TH("2TH", 3),
    B1TI("1TI", 6),
    B2TI("2TI", 4),
    TIT("TIT", 3),
    PHM("PHM", 1),
    HEB("HEB", 13),
    JAS("JAS", 5),
    B1PE("1PE", 5),
    B2PE("2PE", 3),
    B1JN("1JN", 5),
    B2JN("2JN", 1),
    B3JN("3JN", 1),
    JUD("JUD", 1),
    REV("REV", 22);

    private final String code;
    private final int chapters;

    BibleBook(String code, int chapters) {
        this.code = code;
        this.chapters = chapters;
    }

    public String code() {
        return code;
    }

    public int chapters() {
        return chapters;
    }

    /** Gênesis a Malaquias. */
    public boolean isOldTestament() {
        return ordinal() < MAT.ordinal();
    }

    public static Optional<BibleBook> byCode(String code) {
        return Arrays.stream(values()).filter(book -> book.code.equals(code)).findFirst();
    }

    /** Os livros que uma meta abrange. */
    public static List<BibleBook> in(BiblePlanScope scope) {
        return Arrays.stream(values())
                .filter(book -> scope == BiblePlanScope.BIBLE
                        || book.isOldTestament() == (scope == BiblePlanScope.OLD_TESTAMENT))
                .toList();
    }
}
