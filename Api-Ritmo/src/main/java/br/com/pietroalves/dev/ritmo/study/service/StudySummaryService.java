package br.com.pietroalves.dev.ritmo.study.service;

import br.com.pietroalves.dev.ritmo.study.dto.StudySessionResponse;
import br.com.pietroalves.dev.ritmo.study.dto.StudySummaryResponse;
import br.com.pietroalves.dev.ritmo.study.dto.TopicResponse;
import br.com.pietroalves.dev.ritmo.study.model.StudyCalendar;
import br.com.pietroalves.dev.ritmo.study.model.StudyTrack;
import br.com.pietroalves.dev.ritmo.study.model.TopicStatus;
import br.com.pietroalves.dev.ritmo.study.model.TrackStatus;
import br.com.pietroalves.dev.ritmo.study.repository.StudySessionRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTopicRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTrackRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O painel de estudos: hoje, a semana, a sequência e o que vem pela frente. */
@Service
public class StudySummaryService {

    /** Doze semanas, o tamanho do mapa de calor da tela. */
    static final int HISTORY_DAYS = 84;

    private final StudySessionRepository sessions;
    private final StudyTopicRepository topics;
    private final StudyTrackRepository tracks;
    private final UserZone zones;
    private final Clock clock;

    public StudySummaryService(
            StudySessionRepository sessions,
            StudyTopicRepository topics,
            StudyTrackRepository tracks,
            UserZone zones,
            Clock clock) {
        this.sessions = sessions;
        this.topics = topics;
        this.tracks = tracks;
        this.zones = zones;
        this.clock = clock;
    }

    /** @param date o dia de referência; nulo significa hoje, no fuso do usuário */
    @Transactional(readOnly = true)
    public StudySummaryResponse summary(UUID userId, LocalDate date) {
        LocalDate day = date == null
                ? LocalDate.now(clock.withZone(zones.of(userId)))
                : StudyCalendar.requireReasonable(date);
        LocalDate first = day.minusDays(HISTORY_DAYS - 1);
        LocalDate monday = StudyCalendar.weekStart(day);
        // A semana vai até domingo, que pode passar do dia pedido.
        Map<LocalDate, Long> minutes = sessions.minutesByDay(userId, first, monday.plusDays(6)).stream()
                .collect(Collectors.toMap(
                        StudySessionRepository.DayMinutes::getDay, StudySessionRepository.DayMinutes::getMinutes));

        long week = monday.datesUntil(monday.plusDays(7))
                .mapToLong(d -> minutes.getOrDefault(d, 0L))
                .sum();
        List<StudyTrack> active = tracks.findByUserIdAndStatus(userId, TrackStatus.ACTIVE);
        Set<UUID> activeIds = active.stream().map(StudyTrack::getId).collect(Collectors.toSet());
        long target = active.stream()
                .map(StudyTrack::getWeeklyTargetMinutes)
                .filter(Objects::nonNull)
                .mapToLong(Integer::longValue)
                .sum();
        List<StudySummaryResponse.Day> days = first.datesUntil(day.plusDays(1))
                .map(d -> new StudySummaryResponse.Day(d, minutes.getOrDefault(d, 0L)))
                .toList();

        return new StudySummaryResponse(
                day,
                minutes.getOrDefault(day, 0L),
                week,
                target,
                StudyCalendar.streak(sessions.studiedDaysUntil(userId, day), day),
                days,
                sessions.findByUserIdAndDayBetweenOrderByDayDescCreatedAtDesc(userId, day, day).stream()
                        .map(StudySessionResponse::from)
                        .toList(),
                topics.pending(userId, day, TopicStatus.STUDYING, TopicStatus.DONE).stream()
                        .filter(topic -> activeIds.contains(topic.getTrackId()))
                        .map(TopicResponse::from)
                        .toList());
    }
}
