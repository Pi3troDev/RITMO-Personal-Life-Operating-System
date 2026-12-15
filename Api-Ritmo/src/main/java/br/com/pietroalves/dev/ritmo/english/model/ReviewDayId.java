package br.com.pietroalves.dev.ritmo.english.model;

import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.UUID;

/**
 * A chave do contador diário: o usuário e o dia.
 *
 * @param userId o dono
 * @param day    o dia das revisões
 */
@Embeddable
public record ReviewDayId(UUID userId, LocalDate day) implements Serializable {

    private static final long serialVersionUID = 1L;
}
