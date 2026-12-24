package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.PrayerStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Criação e edição de um pedido.
 *
 * @param status nulo mantém o atual; na criação nasce ativo
 */
public record PrayerUpsertRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 4000) String details,
        PrayerStatus status,
        @Size(max = 4000) String testimony) {}
