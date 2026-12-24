package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.Devotional;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code devotionals}, sempre filtrado pelo dono. */
public interface DevotionalRepository extends JpaRepository<Devotional, UUID> {

    List<Devotional> findTop100ByUserIdOrderByDayDesc(UUID userId);

    Optional<Devotional> findByUserIdAndDay(UUID userId, LocalDate day);
}
