package br.com.pietroalves.dev.ritmo.reading.dto;

import br.com.pietroalves.dev.ritmo.common.WebUrl;
import br.com.pietroalves.dev.ritmo.reading.model.BookStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Criação e edição de um livro.
 *
 * @param currentPage página em que a pessoa já está; só vale na criação (depois use o progresso)
 * @param status      nulo mantém o atual (na criação: lendo se já passou da página 0)
 * @param link        onde está o seu exemplar ou a página da editora
 * @param finishedOn  quando terminou; só vale para livro lido (nulo vale hoje)
 */
public record BookRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 120) String author,
        @Size(max = 40) String category,
        @NotNull @Min(1) @Max(20000) Integer totalPages,
        @Min(0) @Max(20000) Integer currentPage,
        BookStatus status,
        @WebUrl String link,
        @Size(max = 4000) String notes,
        @Min(1) @Max(5) Integer rating,
        LocalDate finishedOn) {}
