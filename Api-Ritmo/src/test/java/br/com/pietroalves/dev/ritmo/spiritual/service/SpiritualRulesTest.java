package br.com.pietroalves.dev.ritmo.spiritual.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.FastUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.dto.JournalRequest;
import br.com.pietroalves.dev.ritmo.spiritual.model.Fast;
import br.com.pietroalves.dev.ritmo.spiritual.repository.BibleChapterRepository;
import br.com.pietroalves.dev.ritmo.spiritual.repository.BiblePlanRepository;
import br.com.pietroalves.dev.ritmo.spiritual.repository.FastRepository;
import br.com.pietroalves.dev.ritmo.spiritual.repository.GratitudeEntryRepository;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class SpiritualRulesTest {

    private static final UUID USER = UUID.randomUUID();
    /** 01:00 UTC ainda é a véspera em São Paulo. */
    private static final Instant NOW = Instant.parse("2026-12-11T01:00:00Z");

    private final UserZone zones = mock(UserZone.class);
    private final SpiritualDates dates = new SpiritualDates(zones, TestFixtures.clockAt(NOW));
    private final FastRepository fasts = mock(FastRepository.class);
    private final FastService fasting = new FastService(fasts, TestFixtures.clockAt(NOW));

    @BeforeEach
    void zone() {
        when(zones.of(USER)).thenReturn(ZoneId.of("America/Sao_Paulo"));
    }

    @Test
    void todayFollowsTheUserTimezone() {
        assertThat(dates.today(USER)).isEqualTo(LocalDate.of(2026, 12, 10));
        assertThat(dates.pastOrToday(USER, null)).isEqualTo(LocalDate.of(2026, 12, 10));
        assertThatThrownBy(() -> dates.pastOrToday(USER, LocalDate.of(2026, 12, 11)))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> dates.pastOrToday(USER, LocalDate.of(1999, 12, 31)))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void refusesASecondOngoingFast() {
        Fast ongoing = mock(Fast.class);
        when(ongoing.getId()).thenReturn(UUID.randomUUID());
        when(fasts.findByUserIdAndEndedAtIsNull(USER)).thenReturn(Optional.of(ongoing));
        when(fasts.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        assertThatThrownBy(() -> fasting.create(USER, new FastUpsertRequest("Parcial", null, null, null, null)))
                .isInstanceOf(ConflictException.class);
        verify(fasts, never()).saveAndFlush(any());
    }

    @Test
    void refusesImpossibleFastTimes() {
        Instant future = NOW.plusSeconds(3600);
        assertThatThrownBy(() -> fasting.create(USER, new FastUpsertRequest("Parcial", future, null, "", "")))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> fasting.create(
                        USER, new FastUpsertRequest("Parcial", NOW, NOW.minusSeconds(60), "", "")))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void someoneElsesRecordsDoNotExist() {
        assertThatThrownBy(() -> fasting.end(USER, UUID.randomUUID())).isInstanceOf(ResourceNotFoundException.class);
        JournalService journal = new JournalService(mock(GratitudeEntryRepository.class), dates);
        assertThatThrownBy(() -> journal.update(USER, UUID.randomUUID(), new JournalRequest(null, "x")))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void rejectsBooksAndChaptersThatDoNotExist() {
        BibleChapterRepository chapters = mock(BibleChapterRepository.class);
        BibleService bible = new BibleService(chapters, mock(BiblePlanRepository.class), dates);
        assertThatThrownBy(() -> bible.markChapter(USER, "XXX", 1)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> bible.markChapter(USER, "JUD", 2)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> bible.markChapter(USER, "JUD", 0)).isInstanceOf(ResourceNotFoundException.class);

        bible.markChapter(USER, "JUD", 1);
        verify(chapters).mark(argThat(read -> read.getUserId().equals(USER)
                && read.getBook().equals("JUD")
                && read.getReadOn().equals(LocalDate.of(2026, 12, 10))));
    }
}
