package br.com.pietroalves.dev.ritmo.spiritual.model;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class BibleBookTest {

    private static int chapters(List<BibleBook> books) {
        return books.stream().mapToInt(BibleBook::chapters).sum();
    }

    @Test
    void hasTheSixtySixBooksAndTheirChapters() {
        assertThat(BibleBook.values()).hasSize(66);
        assertThat(BibleBook.in(BiblePlanScope.BIBLE)).hasSize(66);
        assertThat(BibleBook.in(BiblePlanScope.OLD_TESTAMENT)).hasSize(39);
        assertThat(BibleBook.in(BiblePlanScope.NEW_TESTAMENT)).hasSize(27);
        assertThat(chapters(BibleBook.in(BiblePlanScope.OLD_TESTAMENT))).isEqualTo(929);
        assertThat(chapters(BibleBook.in(BiblePlanScope.NEW_TESTAMENT))).isEqualTo(260);
    }

    @Test
    void findsByCode() {
        assertThat(BibleBook.byCode("PSA")).hasValueSatisfying(book -> assertThat(book.chapters()).isEqualTo(150));
        assertThat(BibleBook.byCode("psa")).isEmpty();
    }
}
