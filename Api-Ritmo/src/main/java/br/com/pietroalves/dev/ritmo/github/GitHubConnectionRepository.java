package br.com.pietroalves.dev.ritmo.github;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code github_connections} (a chave é o id do usuário). */
public interface GitHubConnectionRepository extends JpaRepository<GitHubConnection, UUID> {}
