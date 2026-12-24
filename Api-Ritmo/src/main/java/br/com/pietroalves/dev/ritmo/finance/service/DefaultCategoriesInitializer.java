package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.user.event.UserRegisteredEvent;
import br.com.pietroalves.dev.ritmo.finance.model.CategoryKind;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceCategory;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceCategoryRepository;
import java.util.List;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Cria as categorias padrão de quem acabou de se cadastrar. A lista repete a da migração V19, que
 * atendeu quem já tinha conta.
 */
@Component
class DefaultCategoriesInitializer {

    private static final List<String> EXPENSES = List.of(
            "Alimentação", "Moradia", "Transporte", "Saúde", "Educação", "Lazer", "Assinaturas", "Outros");
    private static final List<String> INCOMES = List.of("Salário", "Renda extra", "Rendimentos", "Outros");

    private final FinanceCategoryRepository categories;

    DefaultCategoriesInitializer(FinanceCategoryRepository categories) {
        this.categories = categories;
    }

    @EventListener
    void on(UserRegisteredEvent event) {
        EXPENSES.forEach(name ->
                categories.save(new FinanceCategory(event.userId(), name, CategoryKind.EXPENSE)));
        INCOMES.forEach(name ->
                categories.save(new FinanceCategory(event.userId(), name, CategoryKind.INCOME)));
    }
}
