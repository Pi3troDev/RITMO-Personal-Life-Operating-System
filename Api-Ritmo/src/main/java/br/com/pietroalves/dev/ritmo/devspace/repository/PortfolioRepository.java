package br.com.pietroalves.dev.ritmo.devspace.repository;

import br.com.pietroalves.dev.ritmo.devspace.model.Portfolio;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Um portfólio por usuário. */
public interface PortfolioRepository extends JpaRepository<Portfolio, UUID> {

    Optional<Portfolio> findBySlugAndEnabledTrue(String slug);

    boolean existsBySlugAndUserIdNot(String slug, UUID userId);
}
