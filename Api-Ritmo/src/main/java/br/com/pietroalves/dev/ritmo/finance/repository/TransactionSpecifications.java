package br.com.pietroalves.dev.ritmo.finance.repository;

import br.com.pietroalves.dev.ritmo.finance.model.FinanceTransaction;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.data.jpa.domain.Specification;

/** Peças de filtro da lista de lançamentos (padrão Specification). Um filtro nulo não filtra. */
public final class TransactionSpecifications {

    private TransactionSpecifications() {}

    public static Specification<FinanceTransaction> ownedBy(UUID userId) {
        return (root, query, cb) -> cb.equal(root.get("userId"), userId);
    }

    public static Specification<FinanceTransaction> between(LocalDate from, LocalDate to) {
        return (root, query, cb) -> cb.between(root.get("occurredOn"), from, to);
    }

    /** A conta como origem ou como destino. */
    public static Specification<FinanceTransaction> touching(UUID accountId) {
        return (root, query, cb) -> accountId == null
                ? cb.conjunction()
                : cb.or(cb.equal(root.get("accountId"), accountId), cb.equal(root.get("toAccountId"), accountId));
    }

    public static Specification<FinanceTransaction> inCategory(UUID categoryId) {
        return (root, query, cb) ->
                categoryId == null ? cb.conjunction() : cb.equal(root.get("categoryId"), categoryId);
    }

    public static Specification<FinanceTransaction> ofType(TransactionType type) {
        return (root, query, cb) -> type == null ? cb.conjunction() : cb.equal(root.get("type"), type);
    }
}
