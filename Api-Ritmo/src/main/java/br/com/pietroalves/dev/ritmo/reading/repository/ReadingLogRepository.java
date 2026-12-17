package br.com.pietroalves.dev.ritmo.reading.repository;

import br.com.pietroalves.dev.ritmo.reading.model.ReadingLog;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code reading_logs}. */
public interface ReadingLogRepository extends JpaRepository<ReadingLog, UUID> {

    Optional<ReadingLog> findByBookIdAndReadOn(UUID bookId, LocalDate readOn);

    Optional<ReadingLog> findByIdAndBookId(UUID id, UUID bookId);

    List<ReadingLog> findByBookIdOrderByReadOnDesc(UUID bookId);

    List<ReadingLog> findByUserIdAndReadOnGreaterThanEqual(UUID userId, LocalDate from);

    @Query("select l.readOn from ReadingLog l where l.userId = :userId")
    List<LocalDate> readDays(@Param("userId") UUID userId);
}
