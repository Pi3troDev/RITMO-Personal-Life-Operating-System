package br.com.pietroalves.dev.ritmo.english.model;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.pietroalves.dev.ritmo.english.dto.SettingsRequest;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EnglishSettingsTest {

    @Test
    void theDefaultsMatchTheContract() {
        EnglishSettings settings = EnglishSettings.defaults(UUID.randomUUID());

        assertThat(settings.getClassKeywords())
                .containsExactly("inglês", "ingles", "english", "conversação", "conversation");
        assertThat(settings.getWeeklyGoalMinutes()).isEqualTo(150);
        assertThat(settings.getLevel()).isEqualTo(EnglishLevel.A2);
        assertThat(settings.getTargetLevel()).isEqualTo(EnglishLevel.B2);
        assertThat(settings.getTargetDate()).isNull();
    }

    @Test
    void repeatedKeywordsStayOnceAndTheFirstSpellingWins() {
        EnglishSettings settings = new EnglishSettings(UUID.randomUUID());

        settings.change(new SettingsRequest(
                List.of(" Inglês ", "inglês", "English", "ENGLISH", "aula"),
                null,
                EnglishLevel.B1,
                EnglishLevel.C1,
                null));

        assertThat(settings.getClassKeywords()).containsExactly("Inglês", "English", "aula");
        assertThat(settings.getWeeklyGoalMinutes()).isNull();
        assertThat(settings.getLevel()).isEqualTo(EnglishLevel.B1);
        assertThat(settings.getTargetLevel()).isEqualTo(EnglishLevel.C1);
    }
}
