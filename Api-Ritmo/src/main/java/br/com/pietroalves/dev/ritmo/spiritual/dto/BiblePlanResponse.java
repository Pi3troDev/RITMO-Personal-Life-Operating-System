package br.com.pietroalves.dev.ritmo.spiritual.dto;

import br.com.pietroalves.dev.ritmo.spiritual.model.BiblePlanScope;
import java.time.LocalDate;

/** A meta de leitura com as contas de hoje. */
public record BiblePlanResponse(
        BiblePlanScope scope,
        LocalDate targetDate,
        int totalChapters,
        int readChapters,
        int daysLeft,
        Integer chaptersPerDay) {}
