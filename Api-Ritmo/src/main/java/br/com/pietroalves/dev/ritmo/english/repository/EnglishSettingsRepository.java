package br.com.pietroalves.dev.ritmo.english.repository;

import br.com.pietroalves.dev.ritmo.english.model.EnglishSettings;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code english_settings}; a chave é o próprio usuário. */
public interface EnglishSettingsRepository extends JpaRepository<EnglishSettings, UUID> {}
