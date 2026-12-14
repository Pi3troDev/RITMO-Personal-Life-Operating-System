package br.com.pietroalves.dev.ritmo.github.repository;

import br.com.pietroalves.dev.ritmo.github.model.GitHubConnection;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code github_connections} (a chave é o id do usuário). */
public interface GitHubConnectionRepository extends JpaRepository<GitHubConnection, UUID> {}
