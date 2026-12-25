package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import java.time.LocalDate;
import java.util.UUID;

/** O aviso de um prazo: dispensado vale até o prazo vencer (ou mudar); vencido, ele volta uma vez. */
final class Deadlines {

    private Deadlines() {}

    static Notice notice(NoticeType type, UUID id, String title, LocalDate deadline, LocalDate today) {
        boolean overdue = deadline.isBefore(today);
        String period = overdue ? deadline + ":late" : deadline.toString();
        return new Notice(type, id.toString(), period, title, deadline, null, overdue);
    }
}
