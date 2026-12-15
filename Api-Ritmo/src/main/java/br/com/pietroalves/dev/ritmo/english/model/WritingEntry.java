package br.com.pietroalves.dev.ritmo.english.model;

import br.com.pietroalves.dev.ritmo.english.dto.EntryRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** Um texto do diário de escrita em inglês. */
@Entity
@Table(name = "english_entries")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WritingEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate day;

    private String prompt;

    private String text;

    private int wordCount;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public WritingEntry(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro; a contagem de palavras é sempre refeita aqui. */
    public void change(EntryRequest request) {
        this.day = request.date();
        this.prompt = TextDefaults.orEmpty(request.prompt());
        this.text = request.text().strip();
        this.wordCount = countWords(this.text);
    }

    /** Palavras são os pedaços de texto separados por espaços, tabs ou quebras de linha. */
    public static int countWords(String text) {
        String stripped = text.strip();
        return stripped.isEmpty() ? 0 : stripped.split("\\s+").length;
    }

    /** Quanto o texto conta como prática de escrita: um minuto a cada 20 palavras, no mínimo um. */
    public static int writingMinutes(int wordCount) {
        return Math.max(1, wordCount / 20);
    }
}
