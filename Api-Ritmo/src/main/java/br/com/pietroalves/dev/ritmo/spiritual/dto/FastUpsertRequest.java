package br.com.pietroalves.dev.ritmo.spiritual.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * Criação e edição de um jejum. O sistema só registra: não há duração sugerida, mínima ou máxima.
 *
 * @param startedAt nulo vale agora (na edição, mantém o início)
 * @param endedAt   nulo = em andamento
 */
public record FastUpsertRequest(
        @NotBlank @Size(max = 60) String type,
        Instant startedAt,
        Instant endedAt,
        @Size(max = 500) String purpose,
        @Size(max = 2000) String notes) {}
