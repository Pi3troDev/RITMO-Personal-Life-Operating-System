package br.com.pietroalves.dev.ritmo.english.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.english.dto.CardRequest;
import br.com.pietroalves.dev.ritmo.english.dto.ReviewRequest;
import br.com.pietroalves.dev.ritmo.english.model.CardKind;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCard;
import br.com.pietroalves.dev.ritmo.english.model.ReviewGrade;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishCardRepository;
import br.com.pietroalves.dev.ritmo.english.repository.ReviewDayRepository;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** As regras dos cartões sem banco: janela de datas da revisão, duplicidade e limite. */
class EnglishCardServiceTest {

    private final UUID user = UUID.randomUUID();
    private final EnglishCardRepository cards = mock(EnglishCardRepository.class);
    private final ReviewDayRepository reviewDays = mock(ReviewDayRepository.class);
    private final UserZone zones = mock(UserZone.class);
    private final EnglishCardService service = new EnglishCardService(
            cards,
            reviewDays,
            // 02:00 UTC de 10/03 ainda é a noite de 09/03 em São Paulo.
            new EnglishToday(zones, TestFixtures.clockAt(Instant.parse("2026-03-10T02:00:00Z"))));

    private static CardRequest request(String term, List<String> tags) {
        return new CardRequest(CardKind.WORD, term, "significado", null, null, tags);
    }

    private EnglishCard card(String date) {
        return new EnglishCard(user, LocalDate.parse(date));
    }

    @Test
    void theReviewWindowIsJudgedInTheUsersTimezone() {
        when(zones.of(user)).thenReturn(ZoneId.of("America/Sao_Paulo")); // hoje = 09/03
        UUID id = UUID.randomUUID();
        when(cards.findForUpdate(id, user)).thenAnswer(call -> Optional.of(card("2026-03-09")));

        // De 7 dias atrás (02/03) até 1 dia à frente (10/03).
        for (String ok : List.of("2026-03-02", "2026-03-09", "2026-03-10")) {
            assertThat(service.review(user, id, new ReviewRequest(LocalDate.parse(ok), ReviewGrade.GOOD)).reps())
                    .isEqualTo(1);
        }
        for (String bad : List.of("2026-03-01", "2026-03-11", "2026-01-01")) {
            ReviewRequest tooFar = new ReviewRequest(LocalDate.parse(bad), ReviewGrade.GOOD);
            assertThatThrownBy(() -> service.review(user, id, tooFar))
                    .isInstanceOf(InvalidRequestException.class);
        }
        verify(reviewDays, org.mockito.Mockito.times(3)).increment(any(), any());
    }

    @Test
    void anAbsurdReviewDateIsRefusedBeforeTouchingTheDatabase() {
        assertThatThrownBy(() -> service.review(
                        user, UUID.randomUUID(), new ReviewRequest(LocalDate.of(999999999, 1, 1), ReviewGrade.GOOD)))
                .isInstanceOf(InvalidRequestException.class);
        verify(cards, never()).findForUpdate(any(), any());
    }

    @Test
    void reviewingAMissingOrForeignCardIsNotFoundAndCountsNothing() {
        when(zones.of(user)).thenReturn(ZoneId.of("UTC"));
        when(cards.findForUpdate(any(), any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.review(
                        user, UUID.randomUUID(), new ReviewRequest(LocalDate.parse("2026-03-10"), ReviewGrade.EASY)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(reviewDays, never()).increment(any(), any());
    }

    @Test
    void aRepeatedTermIsAConflictOnCreateAndOnUpdate() {
        when(zones.of(user)).thenReturn(ZoneId.of("UTC"));
        when(cards.termExists(user, "Break down")).thenReturn(true);
        UUID id = UUID.randomUUID();
        when(cards.findByIdAndUserId(id, user)).thenReturn(Optional.of(card("2026-03-10")));
        when(cards.termExistsExcept(user, "Break down", id)).thenReturn(true);

        assertThatThrownBy(() -> service.create(user, request(" Break down ", null)))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.update(user, id, request("Break down", null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void theLimitPerAccountIsAConflict() {
        when(cards.countByUserId(user)).thenReturn((long) EnglishCardService.MAX_PER_USER);

        assertThatThrownBy(() -> service.create(user, request("word", null))).isInstanceOf(ConflictException.class);
        verify(cards, never()).saveAndFlush(any());
    }

    @Test
    void repeatedTagsAreRefusedAfterTrimming() {
        assertThatThrownBy(() -> service.create(user, request("word", List.of("a", " a "))))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void anotherUsersCardIsNotFound() {
        UUID id = UUID.randomUUID();
        when(cards.findByIdAndUserId(id, user)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(user, id, request("word", null)))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(user, id)).isInstanceOf(ResourceNotFoundException.class);
    }
}
