package br.com.pietroalves.dev.ritmo.review.dto;

import br.com.pietroalves.dev.ritmo.review.model.ReviewType;
import java.time.LocalDate;

/**
 * Um período: os números e a reflexão, se já houver.
 *
 * @param today         hoje no fuso do usuário
 * @param snapshot      congelado se a revisão está concluída; senão, calculado agora
 * @param review        nula enquanto nada foi escrito
 * @param previousFocus o foco escrito na revisão do período anterior; vazio se não houver
 */
public record ReviewOverviewResponse(
        ReviewType type,
        LocalDate periodStart,
        LocalDate periodEnd,
        LocalDate today,
        ReviewSnapshot snapshot,
        ReviewResponse review,
        String previousFocus) {}
