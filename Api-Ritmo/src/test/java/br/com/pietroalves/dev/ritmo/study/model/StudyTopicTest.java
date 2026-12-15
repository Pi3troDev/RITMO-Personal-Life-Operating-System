package br.com.pietroalves.dev.ritmo.study.model;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.study.dto.TopicRequest;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class StudyTopicTest {

    private final StudyTopic topic = new StudyTopic(UUID.randomUUID(), UUID.randomUUID());

    private static TopicRequest request(TopicStatus status) {
        return new TopicRequest(" Streams ", status, null, null);
    }

    @Test
    void keepsTheFirstCompletionAndClearsItWhenReopened() {
        Instant first = TestFixtures.NOW;
        topic.change(request(null), first);
        assertThat(topic.getTitle()).isEqualTo("Streams");
        assertThat(topic.getStatus()).isEqualTo(TopicStatus.PLANNED);
        assertThat(topic.getCompletedAt()).isNull();

        topic.change(request(TopicStatus.DONE), first);
        topic.change(request(TopicStatus.DONE), first.plusSeconds(60));
        assertThat(topic.getCompletedAt()).isEqualTo(first);

        topic.change(request(TopicStatus.STUDYING), first);
        assertThat(topic.getCompletedAt()).isNull();
    }

    @Test
    void onlyAPlannedTopicStarts() {
        topic.change(request(TopicStatus.PLANNED), TestFixtures.NOW);
        topic.start();
        assertThat(topic.getStatus()).isEqualTo(TopicStatus.STUDYING);

        topic.change(request(TopicStatus.DONE), TestFixtures.NOW);
        topic.start();
        assertThat(topic.getStatus()).isEqualTo(TopicStatus.DONE);
    }
}
