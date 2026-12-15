package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.english.dto.SettingsRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/** As configurações do Centro de Inglês: uma por usuário, criada na primeira gravação. */
@Entity
@Table(name = "english_settings")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EnglishSettings {

    /** Como o front acha as aulas na agenda enquanto o usuário não escolhe outras palavras. */
    public static final List<String> DEFAULT_KEYWORDS =
            List.of("inglês", "ingles", "english", "conversação", "conversation");

    /** Meta semanal padrão, em minutos. */
    public static final int DEFAULT_WEEKLY_GOAL = 150;

    @Id
    private UUID userId;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> classKeywords;

    private Integer weeklyGoalMinutes;

    private EnglishLevel level;

    private EnglishLevel targetLevel;

    private LocalDate targetDate;

    @UpdateTimestamp
    private Instant updatedAt;

    public EnglishSettings(UUID userId) {
        this.userId = userId;
    }

    /** O que vale para quem nunca salvou nada. Não é gravado no banco. */
    public static EnglishSettings defaults(UUID userId) {
        EnglishSettings settings = new EnglishSettings(userId);
        settings.classKeywords = DEFAULT_KEYWORDS;
        settings.weeklyGoalMinutes = DEFAULT_WEEKLY_GOAL;
        settings.level = EnglishLevel.A2;
        settings.targetLevel = EnglishLevel.B2;
        return settings;
    }

    /** Aplica o formulário inteiro. Palavras repetidas (sem diferenciar maiúsculas) ficam só uma vez. */
    public void change(SettingsRequest request) {
        Map<String, String> unique = new LinkedHashMap<>();
        for (String word : request.classKeywords()) {
            String stripped = word.strip();
            unique.putIfAbsent(stripped.toLowerCase(Locale.ROOT), stripped);
        }
        this.classKeywords = List.copyOf(unique.values());
        this.weeklyGoalMinutes = request.weeklyGoalMinutes();
        this.level = request.level();
        this.targetLevel = request.targetLevel();
        this.targetDate = request.targetDate();
    }
}
