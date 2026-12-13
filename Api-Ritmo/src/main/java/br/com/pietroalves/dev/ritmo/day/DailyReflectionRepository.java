package br.com.pietroalves.dev.ritmo.day;

import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code daily_reflections}. A chave já inclui o dono. */
public interface DailyReflectionRepository extends JpaRepository<DailyReflection, DailyReflection.Key> {
}
