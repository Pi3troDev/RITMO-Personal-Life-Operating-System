package br.com.pietroalves.dev.ritmo.agenda.repository;

import br.com.pietroalves.dev.ritmo.agenda.model.Event;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code events}. */
public interface EventRepository extends JpaRepository<Event, UUID> {

    Optional<Event> findByIdAndUserId(UUID id, UUID userId);

    /**
     * Eventos que podem aparecer em um período: os avulsos que o cruzam e as séries que já começaram
     * (as ocorrências de cada série são calculadas depois, em memória).
     */
    @Query("""
            select e from Event e
            where e.userId = :userId
              and e.startsAt < :to
              and (e.recurrence is not null or e.endsAt > :from)
            """)
    List<Event> findRelevant(
            @Param("userId") UUID userId, @Param("from") Instant from, @Param("to") Instant to);
}
