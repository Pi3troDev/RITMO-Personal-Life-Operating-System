package br.com.pietroalves.dev.ritmo.study.dto;

import br.com.pietroalves.dev.ritmo.common.WebUrl;
import br.com.pietroalves.dev.ritmo.study.model.TopicStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Criação e edição de um tópico.
 *
 * @param status nulo vale {@code planned}
 * @param link   material de apoio; só {@code http} ou {@code https}
 */
public record TopicRequest(
        @NotBlank @Size(max = 200) String title,
        TopicStatus status,
        LocalDate plannedFor,
        @WebUrl String link) {}
