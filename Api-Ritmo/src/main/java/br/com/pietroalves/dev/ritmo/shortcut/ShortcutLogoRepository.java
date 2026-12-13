package br.com.pietroalves.dev.ritmo.shortcut;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Acesso à tabela {@code shortcut_logos}. O dono é conferido antes, pelo atalho. */
public interface ShortcutLogoRepository extends JpaRepository<ShortcutLogo, UUID> {
}
