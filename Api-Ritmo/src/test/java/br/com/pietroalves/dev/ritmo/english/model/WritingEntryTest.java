package br.com.pietroalves.dev.ritmo.english.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class WritingEntryTest {

    @Test
    void wordsAreSeparatedByAnyWhitespace() {
        assertThat(WritingEntry.countWords("I like coffee")).isEqualTo(3);
        assertThat(WritingEntry.countWords("  spaced   out \t words\nnew line\r\nand more  ")).isEqualTo(7);
        assertThat(WritingEntry.countWords("one")).isEqualTo(1);
        assertThat(WritingEntry.countWords("   ")).isZero();
        assertThat(WritingEntry.countWords("")).isZero();
    }

    @Test
    void writingCountsOneMinutePerTwentyWordsWithAMinimumOfOne() {
        assertThat(WritingEntry.writingMinutes(1)).isEqualTo(1);
        assertThat(WritingEntry.writingMinutes(19)).isEqualTo(1);
        assertThat(WritingEntry.writingMinutes(20)).isEqualTo(1);
        assertThat(WritingEntry.writingMinutes(39)).isEqualTo(1);
        assertThat(WritingEntry.writingMinutes(40)).isEqualTo(2);
        assertThat(WritingEntry.writingMinutes(600)).isEqualTo(30);
    }
}
