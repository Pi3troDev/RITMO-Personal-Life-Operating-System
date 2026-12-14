package br.com.pietroalves.dev.ritmo.google.repository;

import br.com.pietroalves.dev.ritmo.google.model.GoogleConnection;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code google_connections} (a chave é o id do usuário). */
public interface GoogleConnectionRepository extends JpaRepository<GoogleConnection, UUID> {}
