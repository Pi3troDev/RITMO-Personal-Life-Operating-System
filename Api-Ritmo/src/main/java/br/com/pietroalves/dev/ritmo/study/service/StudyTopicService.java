package br.com.pietroalves.dev.ritmo.study.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.study.dto.TopicRequest;
import br.com.pietroalves.dev.ritmo.study.dto.TopicResponse;
import br.com.pietroalves.dev.ritmo.study.model.StudyCalendar;
import br.com.pietroalves.dev.ritmo.study.model.StudyTopic;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTopicRepository;
import br.com.pietroalves.dev.ritmo.study.repository.StudyTrackRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os tópicos das trilhas, sempre filtrados pelo dono. */
@Service
public class StudyTopicService {

    static final int MAX_PER_TRACK = 200;

    private final StudyTopicRepository topics;
    private final StudyTrackRepository tracks;
    private final Clock clock;

    public StudyTopicService(StudyTopicRepository topics, StudyTrackRepository tracks, Clock clock) {
        this.topics = topics;
        this.tracks = tracks;
        this.clock = clock;
    }

    /** @param trackId nulo traz os tópicos de todas as trilhas */
    @Transactional(readOnly = true)
    public List<TopicResponse> list(UUID userId, UUID trackId) {
        List<StudyTopic> found;
        if (trackId == null) {
            found = topics.findByUserIdOrderByCreatedAt(userId);
        } else {
            requireTrack(userId, trackId);
            found = topics.findByUserIdAndTrackIdOrderByCreatedAt(userId, trackId);
        }
        return found.stream().map(TopicResponse::from).toList();
    }

    @Transactional
    public TopicResponse create(UUID userId, UUID trackId, TopicRequest request) {
        requireTrack(userId, trackId);
        if (topics.countByTrackId(trackId) >= MAX_PER_TRACK) {
            throw new ConflictException("Limite de " + MAX_PER_TRACK + " tópicos por trilha.");
        }
        StudyTopic topic = new StudyTopic(userId, trackId);
        apply(topic, request);
        return TopicResponse.from(topics.saveAndFlush(topic));
    }

    @Transactional
    public TopicResponse update(UUID userId, UUID topicId, TopicRequest request) {
        StudyTopic topic = require(userId, topicId);
        apply(topic, request);
        return TopicResponse.from(topic);
    }

    /** As sessões registradas no tópico ficam, só sem o vínculo. */
    @Transactional
    public void delete(UUID userId, UUID topicId) {
        topics.delete(require(userId, topicId));
    }

    private void apply(StudyTopic topic, TopicRequest request) {
        if (request.plannedFor() != null) {
            StudyCalendar.requireReasonable(request.plannedFor());
        }
        topic.change(request, clock.instant());
    }

    private StudyTopic require(UUID userId, UUID topicId) {
        return topics.findByIdAndUserId(topicId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Tópico não encontrado."));
    }

    private void requireTrack(UUID userId, UUID trackId) {
        if (!tracks.existsByIdAndUserId(trackId, userId)) {
            throw new ResourceNotFoundException("Trilha não encontrada.");
        }
    }
}
