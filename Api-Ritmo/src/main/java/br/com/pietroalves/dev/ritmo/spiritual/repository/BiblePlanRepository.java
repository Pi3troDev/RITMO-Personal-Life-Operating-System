package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.BiblePlan;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code bible_plans}, sempre filtrado pelo dono. */
public interface BiblePlanRepository extends JpaRepository<BiblePlan, UUID> {
}
