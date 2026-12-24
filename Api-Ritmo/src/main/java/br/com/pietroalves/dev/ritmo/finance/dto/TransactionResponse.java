package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.FinanceTransaction;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Um lançamento. */
public record TransactionResponse(
        UUID id,
        TransactionType type,
        String description,
        long amountCents,
        LocalDate date,
        UUID categoryId,
        UUID accountId,
        UUID toAccountId,
        String note,
        Instant createdAt) {

    public static TransactionResponse from(FinanceTransaction t) {
        return new TransactionResponse(
                t.getId(),
                t.getType(),
                t.getDescription(),
                t.getAmountCents(),
                t.getOccurredOn(),
                t.getCategoryId(),
                t.getAccountId(),
                t.getToAccountId(),
                t.getNote(),
                t.getCreatedAt());
    }
}
