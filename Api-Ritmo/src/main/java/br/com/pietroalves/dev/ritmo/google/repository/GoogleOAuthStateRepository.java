package br.com.pietroalves.dev.ritmo.google.repository;

import br.com.pietroalves.dev.ritmo.google.model.GoogleOAuthState;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/** Acesso à tabela {@code google_oauth_states}. */
public interface GoogleOAuthStateRepository extends JpaRepository<GoogleOAuthState, String> {

    /**
     * Apaga o state e diz quantas linhas sumiram. Usado para "consumir" o state: se duas requisições
     * tentarem ao mesmo tempo, só uma recebe 1; a outra recebe 0 e é recusada.
     */
    @Transactional
    @Modifying
    @Query("delete from GoogleOAuthState s where s.stateHash = :hash")
    int consume(@Param("hash") String hash);

    @Transactional
    @Modifying
    @Query("delete from GoogleOAuthState s where s.expiresAt < :limit")
    int deleteExpiredBefore(@Param("limit") Instant limit);

    /** Cada usuário tem no máximo uma tentativa pendente: apagar as anteriores evita acúmulo. */
    @Transactional
    @Modifying
    @Query("delete from GoogleOAuthState s where s.userId = :userId")
    int deleteByUser(@Param("userId") UUID userId);
}
