package br.com.pietroalves.dev.ritmo.study.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.goal.repository.GoalRepository;
import br.com.pietroalves.dev.ritmo.study.dto.TrackRequest;
import br.com.pietroalves.dev.ritmo.study.dto.TrackResponse;
import br.com.pietroalves.dev.ritmo.study.model.StudyCalendar;
import br.com.pietroalves.dev.ritmo.study.model.StudyTrack;
import br.com.pietroalves.dev.ritmo.study.model.TopicStatus;
import br.com.pietroalves.dev.ritmo.study.repository.StudySessionRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTopicRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTrackRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * As trilhas de estudo. Tudo é filtrado pelo id do dono: o que é de outra pessoa é tratado como
 * inexistente.
 */
@Service
public class StudyTrackService {

    static final int MAX_PER_USER = 50;

    private final StudyTrackRepository tracks;
    private final StudyTopicRepository topics;
    private final StudySessionRepository sessions;
    private final GoalRepository goals;
    private final UserZone zones;
    private final Clock clock;

    public StudyTrackService(
            StudyTrackRepository tracks,
            StudyTopicRepository topics,
            StudySessionRepository sessions,
            GoalRepository goals,
            UserZone zones,
            Clock clock) {
        this.tracks = tracks;
        this.topics = topics;
        this.sessions = sessions;
        this.goals = goals;
        this.zones = zones;
        this.clock = clock;
    }

    /** @param date a semana que se quer ver; nulo significa a de hoje */
    @Transactional(readOnly = true)
    public List<TrackResponse> list(UUID userId, LocalDate date) {
        LocalDate day = date == null ? today(userId) : StudyCalendar.requireReasonable(date);
        return respond(userId, tracks.findByUserIdOrderByCreatedAt(userId), day);
    }

    @Transactional
    public TrackResponse create(UUID userId, TrackRequest request) {
        if (tracks.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " trilhas. Exclua uma para criar outra.");
        }
        requireOwnedGoal(userId, request.goalId());
        StudyTrack track = new StudyTrack(userId);
        track.change(request);
        return respond(userId, tracks.saveAndFlush(track));
    }

    @Transactional
    public TrackResponse update(UUID userId, UUID trackId, TrackRequest request) {
        StudyTrack track = require(userId, trackId);
        requireOwnedGoal(userId, request.goalId());
        track.change(request);
        return respond(userId, track);
    }

    /** Os tópicos vão junto; as sessões ficam, só sem o vínculo (é o banco que garante). */
    @Transactional
    public void delete(UUID userId, UUID trackId) {
        tracks.delete(require(userId, trackId));
    }

    private TrackResponse respond(UUID userId, StudyTrack track) {
        return respond(userId, List.of(track), today(userId)).getFirst();
    }

    private List<TrackResponse> respond(UUID userId, List<StudyTrack> list, LocalDate day) {
        LocalDate monday = StudyCalendar.weekStart(day);
        Map<UUID, StudySessionRepository.TrackMinutes> minutes =
                sessions.minutesByTrack(userId, monday, monday.plusDays(6)).stream()
                        .collect(Collectors.toMap(
                                StudySessionRepository.TrackMinutes::getTrackId, Function.identity()));
        Map<UUID, StudyTopicRepository.Progress> progress =
                topics.progressByTrack(userId, TopicStatus.DONE).stream()
                        .collect(Collectors.toMap(StudyTopicRepository.Progress::getTrackId, Function.identity()));
        return list.stream()
                .map(track -> view(track, minutes.get(track.getId()), progress.get(track.getId())))
                .toList();
    }

    private static TrackResponse view(
            StudyTrack track, StudySessionRepository.TrackMinutes time, StudyTopicRepository.Progress progress) {
        return TrackResponse.from(
                track,
                time == null ? 0 : time.getTotal(),
                time == null ? 0 : time.getPeriod(),
                progress == null ? 0 : progress.getTotal(),
                progress == null ? 0 : progress.getDone());
    }

    private LocalDate today(UUID userId) {
        return LocalDate.now(clock.withZone(zones.of(userId)));
    }

    private StudyTrack require(UUID userId, UUID trackId) {
        return tracks.findByIdAndUserId(trackId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Trilha não encontrada."));
    }

    private void requireOwnedGoal(UUID userId, UUID goalId) {
        if (goalId != null && !goals.existsByIdAndUserId(goalId, userId)) {
            throw new ResourceNotFoundException("Objetivo não encontrado.");
        }
    }
}
