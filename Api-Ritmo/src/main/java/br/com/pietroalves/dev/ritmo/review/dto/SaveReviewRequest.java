package br.com.pietroalves.dev.ritmo.review.dto;

import br.com.pietroalves.dev.ritmo.devspace.dto.StorableText;
import jakarta.validation.constraints.Size;

/**
 * O que a pessoa escreveu. Substitui o que havia; campo ausente vira texto vazio.
 *
 * @param complete verdadeiro conclui a revisão e congela os números; falso a mantém (ou volta a) rascunho
 */
public record SaveReviewRequest(
        @Size(max = MAX_TEXT) @StorableText String wentWell,
        @Size(max = MAX_TEXT) @StorableText String improve,
        @Size(max = MAX_TEXT) @StorableText String nextFocus,
        boolean complete) {

    public static final int MAX_TEXT = 4000;
}
