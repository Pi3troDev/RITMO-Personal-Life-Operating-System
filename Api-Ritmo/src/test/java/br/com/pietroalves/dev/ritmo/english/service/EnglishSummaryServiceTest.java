package br.com.pietroalves.dev.ritmo.english.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.english.dto.SummaryResponse;
import br.com.pietroalves.dev.ritmo.english.model.EnglishSettings;
import br.com.pietroalves.dev.ritmo.english.model.PracticeSkill;
import br.com.pietroalves.dev.ritmo.english.model.ReviewDay;
import br.com.pietroalves.dev.ritmo.english.model.ReviewDayId;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishCardRepository;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishLessonRepository;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishSettingsRepository;
import br.com.pietroalves.dev.ritmo.english.repository.PracticeLogRepository;
import br.com.pietroalves.dev.ritmo.english.repository.ReviewDayRepository;
import br.com.pietroalves.dev.ritmo.english.repository.WritingEntryRepository;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** O resumo com repositórios de mentira: quinta-feira, 17/12/2026 (a semana vai de 14 a 20). */
class EnglishSummaryServiceTest {

    private static final LocalDate THURSDAY = LocalDate.parse("2026-12-17");

    private final UUID user = UUID.randomUUID();
    private final PracticeLogRepository practice = mock(PracticeLogRepository.class);
    private final WritingEntryRepository entries = mock(WritingEntryRepository.class);
    private final EnglishLessonRepository lessons = mock(EnglishLessonRepository.class);
    private final ReviewDayRepository reviewDays = mock(ReviewDayRepository.class);
    private final EnglishCardRepository cards = mock(EnglishCardRepository.class);
    private final EnglishSettingsRepository settings = mock(EnglishSettingsRepository.class);
    private final UserZone zones = mock(UserZone.class);
    private final EnglishSummaryService service = new EnglishSummaryService(
            practice,
            entries,
            lessons,
            reviewDays,
            cards,
            settings,
            new EnglishToday(zones, TestFixtures.clockAt(Instant.parse("2026-12-17T15:00:00Z"))));

    private static LocalDate day(String date) {
        return LocalDate.parse(date);
    }

    private static PracticeLogRepository.SkillMinutes skill(String date, PracticeSkill skill, long minutes) {
        return new PracticeLogRepository.SkillMinutes() {
            @Override
            public LocalDate getDay() {
                return day(date);
            }

            @Override
            public PracticeSkill getSkill() {
                return skill;
            }

            @Override
            public long getMinutes() {
                return minutes;
            }
        };
    }

    private static EnglishLessonRepository.DayMinutes lesson(String date, long minutes) {
        return new EnglishLessonRepository.DayMinutes() {
            @Override
            public LocalDate getDay() {
                return day(date);
            }

            @Override
            public long getMinutes() {
                return minutes;
            }
        };
    }

    private static WritingEntryRepository.DayWords words(String date, int count) {
        return new WritingEntryRepository.DayWords() {
            @Override
            public LocalDate getDay() {
                return day(date);
            }

            @Override
            public int getWordCount() {
                return count;
            }
        };
    }

    private static ReviewDay reviewed(String date, long count) {
        ReviewDay row = mock(ReviewDay.class);
        when(row.getId()).thenReturn(new ReviewDayId(UUID.randomUUID(), day(date)));
        when(row.getReviews()).thenReturn(count);
        return row;
    }

    @Test
    void sumsTheWeekBySkillWithClassesAsSpeakingAndEntriesAsWriting() {
        when(practice.minutesBySkill(eq(user), any(), any()))
                .thenReturn(List.of(
                        skill("2026-12-14", PracticeSkill.LISTENING, 30),
                        skill("2026-12-16", PracticeSkill.LISTENING, 15),
                        skill("2026-12-17", PracticeSkill.READING, 20),
                        skill("2026-12-17", PracticeSkill.SPEAKING, 10),
                        // domingo passado: fora da semana
                        skill("2026-12-13", PracticeSkill.READING, 99)));
        when(lessons.minutesByDay(eq(user), any(), any()))
                .thenReturn(List.of(lesson("2026-12-15", 50), lesson("2026-12-10", 60)));
        when(entries.wordsByDay(eq(user), any(), any()))
                .thenReturn(List.of(words("2026-12-17", 45), words("2026-12-17", 5), words("2026-12-12", 400)));

        SummaryResponse summary = service.summary(user, THURSDAY);

        assertThat(summary.date()).isEqualTo(THURSDAY);
        assertThat(summary.week().start()).isEqualTo(day("2026-12-14"));
        assertThat(summary.week().minutesBySkill())
                .isEqualTo(new SummaryResponse.Skills(45, 20, 60, 3)); // texto de 45 palavras = 2 min; de 5 = 1 min
        assertThat(summary.week().totalMinutes()).isEqualTo(128);
        assertThat(summary.week().classMinutes()).isEqualTo(50);
        // Quinta: 20 de leitura + 10 de fala + 3 de escrita.
        assertThat(summary.today().minutes()).isEqualTo(33);
    }

    @Test
    void theHeatmapHasEightyFourDaysFromTheOldestToTheNewest() {
        when(practice.minutesBySkill(eq(user), any(), any()))
                .thenReturn(List.of(skill("2026-12-17", PracticeSkill.READING, 20)));
        // Os mocks são criados antes do when(): criar um mock dentro de um stubbing quebra o Mockito.
        ReviewDay wednesday = reviewed("2026-12-16", 7);
        ReviewDay thursday = reviewed("2026-12-17", 4);
        when(reviewDays.between(eq(user), any(), any())).thenReturn(List.of(wednesday, thursday));

        SummaryResponse summary = service.summary(user, THURSDAY);

        assertThat(summary.days()).hasSize(84);
        assertThat(summary.days().getFirst().date()).isEqualTo(THURSDAY.minusDays(83));
        assertThat(summary.days().getLast()).isEqualTo(new SummaryResponse.Day(THURSDAY, 20, 4));
        assertThat(summary.days().get(82)).isEqualTo(new SummaryResponse.Day(day("2026-12-16"), 0, 7));
        assertThat(summary.days().getFirst()).isEqualTo(new SummaryResponse.Day(THURSDAY.minusDays(83), 0, 0));
        assertThat(summary.today().reviews()).isEqualTo(4);
    }

    @Test
    void streakCountsReviewsPracticeClassesAndEntriesAndForgivesAnEmptyToday() {
        when(reviewDays.reviewedDaysUntil(user, THURSDAY)).thenReturn(Set.of(day("2026-12-16")));
        when(practice.practicedDaysUntil(user, THURSDAY)).thenReturn(Set.of(day("2026-12-15")));
        when(lessons.lessonDaysUntil(user, THURSDAY)).thenReturn(Set.of(day("2026-12-14")));
        when(entries.writtenDaysUntil(user, THURSDAY)).thenReturn(Set.of(day("2026-12-13"), day("2026-12-10")));

        // Hoje (17) ainda está vazio: conta 16, 15, 14, 13; o 12 falta.
        assertThat(service.summary(user, THURSDAY).streak()).isEqualTo(4);
    }

    @Test
    void cardsAreSplitIntoNewLearningAndMastered() {
        when(cards.countByUserId(user)).thenReturn(30L);
        when(cards.countByUserIdAndReps(user, 0)).thenReturn(10L);
        when(cards.countByUserIdAndIntervalDaysGreaterThanEqual(user, 21)).thenReturn(5L);
        when(cards.countByUserIdAndDueOnLessThanEqual(user, THURSDAY)).thenReturn(12L);

        assertThat(service.summary(user, THURSDAY).cards()).isEqualTo(new SummaryResponse.Cards(30, 10, 15, 5, 12));
    }

    @Test
    void theGoalIsTheDefaultUntilSavedAndNullWhenTurnedOff() {
        assertThat(service.summary(user, THURSDAY).week().goalMinutes()).isEqualTo(150);

        EnglishSettings off = mock(EnglishSettings.class);
        when(off.getWeeklyGoalMinutes()).thenReturn(null);
        when(settings.findById(user)).thenReturn(Optional.of(off));
        assertThat(service.summary(user, THURSDAY).week().goalMinutes()).isNull();

        EnglishSettings custom = mock(EnglishSettings.class);
        when(custom.getWeeklyGoalMinutes()).thenReturn(300);
        when(settings.findById(user)).thenReturn(Optional.of(custom));
        assertThat(service.summary(user, THURSDAY).week().goalMinutes()).isEqualTo(300);
    }

    @Test
    void noDateMeansTodayInTheUsersZone() {
        // 15:00 UTC é 12:00 em São Paulo e 00:00 de sexta em Tóquio.
        when(zones.of(user)).thenReturn(ZoneOffset.ofHours(-3));
        assertThat(service.summary(user, null).date()).isEqualTo(THURSDAY);
        when(zones.of(user)).thenReturn(ZoneOffset.ofHours(9));
        assertThat(service.summary(user, null).date()).isEqualTo(THURSDAY.plusDays(1));
    }

    @Test
    void absurdDatesAreRefused() {
        assertThatThrownBy(() -> service.summary(user, LocalDate.of(999999999, 1, 1)))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service.summary(user, day("1990-01-01")))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void anEmptyAccountHasAllZeros() {
        SummaryResponse summary = service.summary(user, day("2026-12-20")); // domingo

        assertThat(summary.week().start()).isEqualTo(day("2026-12-14"));
        assertThat(summary.today()).isEqualTo(new SummaryResponse.Today(0, 0));
        assertThat(summary.week().minutesBySkill()).isEqualTo(new SummaryResponse.Skills(0, 0, 0, 0));
        assertThat(summary.streak()).isZero();
        assertThat(summary.cards()).isEqualTo(new SummaryResponse.Cards(0, 0, 0, 0, 0));
    }
}
