package br.com.pietroalves.dev.ritmo.spiritual.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Um momento de oração.
 *
 * @param date      nulo vale hoje
 * @param requestId pedido pelo qual se orou (opcional)
 */
public record PrayerLogRequest(
        LocalDate date, @Min(1) @Max(1440) Integer minutes, @Size(max = 2000) String note, UUID requestId) {}
