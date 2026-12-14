package br.com.pietroalves.dev.ritmo.user.repository;

import br.com.pietroalves.dev.ritmo.user.model.User;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code users}. O Spring cria a implementação sozinho. */
public interface UserRepository extends JpaRepository<User, UUID> {

    // lower(email) é a mesma expressão do índice ux_users_email, então o banco consegue usá-lo.
    @Query("select u from User u where lower(u.email) = lower(:email)")
    Optional<User> findByEmail(@Param("email") String email);

    @Query("select count(u) > 0 from User u where lower(u.email) = lower(:email)")
    boolean existsByEmail(@Param("email") String email);
}
