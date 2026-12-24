package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.CategoryKind;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceCategory;
import java.util.UUID;

/** Uma categoria. */
public record CategoryResponse(UUID id, String name, CategoryKind kind) {

    public static CategoryResponse from(FinanceCategory category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getKind());
    }
}
