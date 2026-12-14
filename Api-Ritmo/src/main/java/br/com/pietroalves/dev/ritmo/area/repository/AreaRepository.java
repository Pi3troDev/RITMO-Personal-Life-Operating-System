package br.com.pietroalves.dev.ritmo.area.repository;

import br.com.pietroalves.dev.ritmo.area.model.Area;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    /** Maior posição já usada pelo usuário (-1 se ele ainda não tem áreas). */
    @Query("select coalesce(max(a.position), -1) from Area a where a.user.id = :userId")
    int maxPosition(@Param("userId") UUID userId);
}
