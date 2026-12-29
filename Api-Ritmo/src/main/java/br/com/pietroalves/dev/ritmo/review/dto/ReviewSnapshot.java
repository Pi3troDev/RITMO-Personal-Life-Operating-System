package br.com.pietroalves.dev.ritmo.review.dto;

import java.time.LocalDate;

/**
 * O período lado a lado com o anterior. É isto que fica congelado quando a revisão é concluída.
 *
 * @param comparedToDate verdadeiro quando o período não tinha acabado e o anterior conta só até o mesmo dia
 */
public record ReviewSnapshot(
        ReviewNumbers current,
        ReviewNumbers previous,
        LocalDate comparisonStart,
        LocalDate comparisonEnd,
        boolean comparedToDate) {}
