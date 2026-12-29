package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import java.util.List;
import java.util.Set;

/**
 * De onde vêm os avisos (padrão Strategy): cada assunto tem a sua fonte. Um tipo novo de aviso é uma
 * classe nova, sem mudar o {@link NotificationService}.
 */
public interface NoticeSource {

    /** Os tipos que esta fonte produz; se todos estiverem desligados, ela nem é consultada. */
    Set<NoticeType> types();

    /** Os avisos de agora da pessoa do contexto. */
    List<Notice> find(NoticeContext context);
}
