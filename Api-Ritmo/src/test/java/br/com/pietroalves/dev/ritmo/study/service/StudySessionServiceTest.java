package br.com.pietroalves.dev.ritmo.study.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.study.dto.StudySessionRequest;
import br.com.pietroalves.dev.ritmo.study.model.StudySession;
import br.com.pietroalves.dev.ritmo.study.repository.StudySessionRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTopicRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTrackRepository;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class StudySessionServiceTest {

    private final UUID user = UUID.randomUUID();
    private final StudySessionRepository sessions = mock(StudySessionRepository.class);
    private final UserZone zones = mock(UserZone.class);
    private final StudySessionService service = new StudySessionService(
            sessions,
            mock(StudyTopicRepository.class),
            mock(StudyTrackRepository.class),
            zones,
            // 02:00 em Londres ainda é a noite anterior em São Paulo.
            TestFixtures.clockAt(Instant.parse("2026-03-10T02:00:00Z")));

    private static StudySessionRequest on(String date) {
        return new StudySessionRequest(null, null, LocalDate.parse(date), 30, "Records", null);
    }

    @Test
    void theFutureIsJudgedInTheUsersTimezone() {
        when(sessions.saveAndFlush(any(StudySession.class))).thenAnswer(call -> call.getArgument(0));

        when(zones.of(user)).thenReturn(ZoneId.of("America/Sao_Paulo"));
        assertThatThrownBy(() -> service.create(user, on("2026-03-10"))).isInstanceOf(InvalidRequestException.class);
        assertThat(service.create(user, on("2026-03-09")).notes()).isEmpty();

        when(zones.of(user)).thenReturn(ZoneId.of("UTC"));
        assertThat(service.create(user, on("2026-03-10")).date()).isEqualTo(LocalDate.parse("2026-03-10"));
    }
}
