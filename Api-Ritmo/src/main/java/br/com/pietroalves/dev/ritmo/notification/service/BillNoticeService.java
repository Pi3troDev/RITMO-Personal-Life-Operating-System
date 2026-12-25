package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.finance.model.TransactionType;
import br.com.pietroalves.dev.ritmo.finance.service.RecurrenceService;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import java.time.YearMonth;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/** Contas fixas (saídas) do mês ainda não lançadas. O aviso não leva o valor. */
@Service
public class BillNoticeService implements NoticeSource {

    private final RecurrenceService recurrences;

    public BillNoticeService(RecurrenceService recurrences) {
        this.recurrences = recurrences;
    }

    @Override
    public Set<NoticeType> types() {
        return Set.of(NoticeType.BILL);
    }

    @Override
    public List<Notice> find(NoticeContext context) {
        String month = YearMonth.from(context.today()).toString();
        return recurrences.list(context.userId(), month).stream()
                .filter(bill -> bill.active()
                        && bill.type() == TransactionType.EXPENSE
                        && bill.dueDate() != null
                        && bill.transactionId() == null)
                .map(bill -> new Notice(
                        NoticeType.BILL,
                        bill.id().toString(),
                        month,
                        bill.description(),
                        bill.dueDate(),
                        null,
                        bill.dueDate().isBefore(context.today())))
                .toList();
    }
}
