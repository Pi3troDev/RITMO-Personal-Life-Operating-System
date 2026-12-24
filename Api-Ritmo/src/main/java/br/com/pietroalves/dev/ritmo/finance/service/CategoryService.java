package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.finance.dto.CategoryRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.CategoryResponse;
import br.com.pietroalves.dev.ritmo.finance.model.CategoryKind;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceCategory;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceCategoryRepository;
import java.text.Collator;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As categorias: as padrão (criadas no cadastro) e as que a pessoa inventar. */
@Service
public class CategoryService {

    static final int MAX_PER_USER = 60;

    private final FinanceCategoryRepository categories;

    public CategoryService(FinanceCategoryRepository categories) {
        this.categories = categories;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list(UUID userId) {
        Collator alphabetical = Collator.getInstance(Locale.forLanguageTag("pt-BR"));
        return categories.findByUserId(userId).stream()
                .sorted(Comparator.comparing(FinanceCategory::getKind)
                        .thenComparing(FinanceCategory::getName, alphabetical))
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional
    public CategoryResponse create(UUID userId, CategoryRequest request) {
        if (categories.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " categorias.");
        }
        requireFreeName(userId, request.kind(), request.name(), null);
        return CategoryResponse.from(
                categories.saveAndFlush(new FinanceCategory(userId, request.name(), request.kind())));
    }

    @Transactional
    public CategoryResponse rename(UUID userId, UUID categoryId, String name) {
        FinanceCategory category = require(userId, categoryId);
        requireFreeName(userId, category.getKind(), name, categoryId);
        category.rename(name);
        return CategoryResponse.from(category);
    }

    /** Os lançamentos ficam "sem categoria"; o planejado dela é apagado. */
    @Transactional
    public void delete(UUID userId, UUID categoryId) {
        categories.delete(require(userId, categoryId));
    }

    FinanceCategory require(UUID userId, UUID categoryId) {
        return categories.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada."));
    }

    /** A categoria (opcional) de uma entrada ou saída precisa ser do usuário e do mesmo sentido. */
    void requireMatching(UUID userId, UUID categoryId, TransactionType type) {
        if (categoryId == null) {
            return;
        }
        CategoryKind expected = type == TransactionType.INCOME ? CategoryKind.INCOME : CategoryKind.EXPENSE;
        if (require(userId, categoryId).getKind() != expected) {
            throw new InvalidRequestException("A categoria não combina com o tipo do lançamento.");
        }
    }

    private void requireFreeName(UUID userId, CategoryKind kind, String name, UUID own) {
        categories.findByUserIdAndKindAndNameIgnoreCase(userId, kind, name.strip())
                .filter(other -> !other.getId().equals(own))
                .ifPresent(other -> {
                    throw new ConflictException("Já existe uma categoria com este nome.");
                });
    }
}
