package br.com.pietroalves.dev.ritmo.finance.dto;

import br.com.pietroalves.dev.ritmo.finance.model.Recurrence;
import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;

/**
 * Uma conta fixa vista num mês.
 *
 * @param dueDate       vencimento naquele mês; nulo se ela não vale nele
 * @param transactionId o lançamento que a pagou naquele mês, se houver
 */
public record RecurrenceResponse(
        UUID id,
        TransactionType type,
        String description,
        long amountCents,
        UUID categoryId,
        UUID accountId,
        int dayOfMonth,
        boolean active,
        LocalDate dueDate,
        UUID transactionId) {

    public static RecurrenceResponse from(Recurrence r, YearMonth month, UUID transactionId) {
        return new RecurrenceResponse(
                r.getId(),
                r.getType(),
                r.getDescription(),
                r.getAmountCents(),
                r.getCategoryId(),
                r.getAccountId(),
                r.getDayOfMonth(),
                r.isActive(),
                r.appliesTo(month) ? r.dueDate(month) : null,
                transactionId);
    }
}
