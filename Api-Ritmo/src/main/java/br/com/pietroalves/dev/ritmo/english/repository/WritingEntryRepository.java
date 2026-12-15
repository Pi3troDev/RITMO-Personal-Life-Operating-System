package br.com.pietroalves.dev.ritmo.english.repository;

import br.com.pietroalves.dev.ritmo.english.model.WritingEntry;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Acesso à tabela {@code english_entries}, sempre filtrado pelo dono. */
public interface WritingEntryRepository extends JpaRepository<WritingEntry, UUID> {

    /** O tamanho de um texto, para contar os minutos de escrita do dia. */
    interface DayWords {
        LocalDate getDay();

        int getWordCount();
    }

    Optional<WritingEntry> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    /** Os mais recentes primeiro. */
    List<WritingEntry> findByUserIdOrderByDayDescCreatedAtDescIdDesc(UUID userId);

    @Query("""
            select e.day as day, e.wordCount as wordCount
            from WritingEntry e
            where e.userId = :userId and e.day between :from and :to""")
    List<DayWords> wordsByDay(UUID userId, LocalDate from, LocalDate to);

    /** Todos os dias com texto até a data, para contar a sequência. */
    @Query("select distinct e.day from WritingEntry e where e.userId = :userId and e.day <= :date")
    Set<LocalDate> writtenDaysUntil(UUID userId, LocalDate date);
}
