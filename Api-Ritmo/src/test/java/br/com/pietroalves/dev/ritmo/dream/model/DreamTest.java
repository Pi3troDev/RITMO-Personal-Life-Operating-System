package br.com.pietroalves.dev.ritmo.dream.model;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.dream.dto.DreamRequest;
import br.com.pietroalves.dev.ritmo.support.TestFixtures;
import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class DreamTest {

    private static DreamRequest request(Integer manual, Boolean achieved) {
        return new DreamRequest("  Morar fora  ", null, null, null, manual, achieved);
    }

    @Test
    void progressComesFromTheGoalOrFromTheUser() {
        Dream dream = new Dream(UUID.randomUUID());
        dream.change(request(30, null), TestFixtures.NOW);

        assertThat(dream.getTitle()).isEqualTo("Morar fora");
        assertThat(dream.getWhy()).isEmpty();
        assertThat(dream.progress(null)).isEqualTo(30);
        assertThat(dream.progress(75)).isEqualTo(75);
        assertThat(dream.progress(0)).isZero();
    }

    @Test
    void anAchievedDreamIsCompleteAndKeepsItsDateUntilReopened() {
        Dream dream = new Dream(UUID.randomUUID());
        dream.change(request(null, true), TestFixtures.NOW);
        dream.change(request(null, true), TestFixtures.NOW.plus(Duration.ofDays(3)));

        assertThat(dream.getAchievedAt()).isEqualTo(TestFixtures.NOW);
        assertThat(dream.progress(10)).isEqualTo(100);

        dream.change(request(null, false), TestFixtures.NOW);
        assertThat(dream.getAchievedAt()).isNull();
        assertThat(dream.progress(null)).isZero();
    }

    @Test
    void theImageVersionChangesWithEachPhoto() {
        Dream dream = new Dream(UUID.randomUUID());
        dream.imageReplaced();
        UUID first = dream.getImageVersion();
        dream.imageReplaced();

        assertThat(dream.getImageVersion()).isNotNull().isNotEqualTo(first);
        dream.imageRemoved();
        assertThat(dream.getImageVersion()).isNull();
    }
}
