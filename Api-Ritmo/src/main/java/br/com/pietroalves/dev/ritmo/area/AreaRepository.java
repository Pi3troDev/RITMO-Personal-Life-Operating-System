package br.com.pietroalves.dev.ritmo.area;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Acesso à tabela {@code areas}. O Spring monta a consulta a partir do NOME do método.
 * Regra de segurança: toda busca filtra por usuário.
 */
public interface AreaRepository extends JpaRepository<Area, UUID> {

    /** Áreas ativas (não arquivadas) do usuário, na ordem de exibição. */
    List<Area> findByUserIdAndArchivedAtIsNullOrderByPositionAsc(UUID userId);

    /** Só devolve a área se ela for deste usuário. */
    Optional<Area> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByUserIdAndName(UUID userId, String name);
}
