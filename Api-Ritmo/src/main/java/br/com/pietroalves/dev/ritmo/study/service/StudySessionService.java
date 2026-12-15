package br.com.pietroalves.dev.ritmo.study.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.study.dto.StudySessionRequest;
import br.com.pietroalves.dev.ritmo.study.dto.StudySessionResponse;
import br.com.pietroalves.dev.ritmo.study.model.StudyCalendar;
import br.com.pietroalves.dev.ritmo.study.model.StudySession;
import br.com.pietroalves.dev.ritmo.study.model.StudyTopic;
import br.com.pietroalves.dev.ritmo.study.repository.StudySessionRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTopicRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTrackRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As sessões de estudo, sempre filtradas pelo dono. */
@Service
public class StudySessionService {

    static final int MAX_PER_DAY = 50;

    /** Pouco mais de um ano, como nos registros de hábitos. */
    static final int MAX_RANGE_DAYS = 400;

    private final StudySessionRepository sessions;
    private final StudyTopicRepository topics;
    private final StudyTrackRepository tracks;
    private final UserZone zones;
    private final Clock clock;

    public StudySessionService(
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

    @Transactional(readOnly = true)
    public List<StudySessionResponse> list(UUID userId, LocalDate from, LocalDate to) {
        StudyCalendar.requireReasonable(from);
        StudyCalendar.requireReasonable(to);
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) >= MAX_RANGE_DAYS) {
            throw new InvalidRequestException("Período inválido: use de 1 a " + MAX_RANGE_DAYS + " dias.");
        }
        return sessions.findByUserIdAndDayBetweenOrderByDayDescCreatedAtDesc(userId, from, to).stream()
                .map(StudySessionResponse::from)
                .toList();
    }

    @Transactional
    public StudySessionResponse create(UUID userId, StudySessionRequest request) {
        StudySession session = new StudySession(userId);
        apply(userId, session, request);
        return StudySessionResponse.from(sessions.saveAndFlush(session));
    }

    @Transactional
    public StudySessionResponse update(UUID userId, UUID sessionId, StudySessionRequest request) {
        StudySession session = require(userId, sessionId);
        apply(userId, session, request);
        return StudySessionResponse.from(session);
    }

    @Transactional
    public void delete(UUID userId, UUID sessionId) {
        sessions.delete(require(userId, sessionId));
    }

    /** Confere a data e os vínculos antes de gravar. */
    private void apply(UUID userId, StudySession session, StudySessionRequest request) {
        StudyCalendar.requireReasonable(request.date());
        if (request.date().isAfter(LocalDate.now(clock.withZone(zones.of(userId))))) {
            throw new InvalidRequestException("Só é possível registrar de hoje para trás.");
        }
        // Só conta quando a sessão entra numa data: ao criar, ou ao mudar o dia de uma que já existe.
        if (!request.date().equals(session.getDay())
                && sessions.countByUserIdAndDay(userId, request.date()) >= MAX_PER_DAY) {
            throw new ConflictException("Limite de " + MAX_PER_DAY + " sessões por dia.");
        }
        UUID trackId = request.trackId();
        if (trackId != null && !tracks.existsByIdAndUserId(trackId, userId)) {
            throw new ResourceNotFoundException("Trilha não encontrada.");
        }
        if (request.topicId() != null) {
            StudyTopic topic = topics.findByIdAndUserId(request.topicId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Tópico não encontrado."));
            if (trackId != null && !trackId.equals(topic.getTrackId())) {
                throw new InvalidRequestException("O tópico não pertence à trilha informada.");
            }
            trackId = topic.getTrackId();
            // Só na primeira vez: corrigir uma sessão antiga não desfaz o que se mudou no tópico depois.
            if (!topic.getId().equals(session.getTopicId())) {
                topic.start();
            }
        }
        session.change(request, trackId);
    }

    private StudySession require(UUID userId, UUID sessionId) {
        return sessions.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada."));
    }
}
