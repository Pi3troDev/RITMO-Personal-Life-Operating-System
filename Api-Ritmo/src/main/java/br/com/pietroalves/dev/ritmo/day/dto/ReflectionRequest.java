package br.com.pietroalves.dev.ritmo.day.dto;

import br.com.pietroalves.dev.ritmo.day.model.Mood;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * A reflexão de um dia. Os textos podem ficar vazios e o humor é opcional.
 *
 * @param accomplished o que consegui fazer
 * @param pending      o que ficou pendente
 * @param learned      o que aprendi
 * @param improve      o que melhorar amanhã
 * @param mood         como foi o dia
 */
public record ReflectionRequest(
        @NotNull @Size(max = 4000) String accomplished,
        @NotNull @Size(max = 4000) String pending,
        @NotNull @Size(max = 4000) String learned,
        @NotNull @Size(max = 4000) String improve,
        Mood mood) {}
