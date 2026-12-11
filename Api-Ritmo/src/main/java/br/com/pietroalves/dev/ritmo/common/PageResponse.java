package br.com.pietroalves.dev.ritmo.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/**
 * Formato estável de listas paginadas. Evita expor a classe interna {@code PageImpl} do Spring
 * no contrato da API.
 *
 * @param <T> tipo de cada item
 */
public record PageResponse<T>(List<T> items, int page, int size, long totalItems, int totalPages) {

    /** Converte uma página de entidades em uma página de DTOs. */
    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> mapper) {
        return new PageResponse<>(
                page.getContent().stream().map(mapper).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages());
    }
}
