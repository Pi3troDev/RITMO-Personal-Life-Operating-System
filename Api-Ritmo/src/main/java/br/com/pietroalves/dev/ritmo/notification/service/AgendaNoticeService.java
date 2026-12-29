package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.AgendaKind;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import br.com.pietroalves.dev.ritmo.agenda.service.AgendaService;
import br.com.pietroalves.dev.ritmo.english.service.EnglishSettingsService;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import java.nio.charset.StandardCharsets;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Compromissos de hoje e de amanhã (inclusive os do Google, se ligado) e as aulas de inglês, que são os
 * compromissos com uma das palavras-chave do módulo Inglês no nome.
 */
@Service
public class AgendaNoticeService implements NoticeSource {

    private final AgendaService agenda;
    private final EnglishSettingsService english;

    public AgendaNoticeService(AgendaService agenda, EnglishSettingsService english) {
        this.agenda = agenda;
        this.english = english;
    }

    @Override
    public Set<NoticeType> types() {
        return Set.of(NoticeType.EVENT, NoticeType.ENGLISH);
    }

    @Override
    public List<Notice> find(NoticeContext context) {
        // Com o aviso de inglês desligado, a aula continua sendo um compromisso comum.
        List<String> keywords = context.preferences().isEnglish()
                ? english.get(context.userId()).classKeywords().stream()
                        .map(word -> word.toLowerCase(Locale.ROOT))
                        .toList()
                : List.of();
        return agenda.between(context.userId(), context.today(), context.today().plusDays(1)).stream()
                .filter(item -> item.kind() != AgendaKind.TASK) // tarefas têm o próprio aviso
                .filter(item -> item.status() == EventStatus.SCHEDULED)
                .filter(item -> item.end().isAfter(context.now()))
                .map(item -> notice(item, context, keywords))
                .toList();
    }

    private static Notice notice(AgendaItem item, NoticeContext context, List<String> keywords) {
        String title = item.title().toLowerCase(Locale.ROOT);
        boolean lesson = keywords.stream().anyMatch(title::contains);
        ZonedDateTime start = item.start().atZone(context.zone());
        // Os ids do Google podem ser longos: a chave guarda um resumo de tamanho fixo.
        String ref = item.kind() == AgendaKind.GOOGLE
                ? UUID.nameUUIDFromBytes(item.refId().getBytes(StandardCharsets.UTF_8)).toString()
                : item.refId();
        return new Notice(
                lesson ? NoticeType.ENGLISH : NoticeType.EVENT,
                ref,
                start.toLocalDate().toString(),
                item.title(),
                start.toLocalDate(),
                item.allDay() ? null : start.toLocalTime(),
                false);
    }
}
