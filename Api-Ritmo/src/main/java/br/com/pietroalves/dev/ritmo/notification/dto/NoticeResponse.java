package br.com.pietroalves.dev.ritmo.notification.dto;

import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalDate;
import java.time.LocalTime;

/** Um aviso como a tela o mostra. */
public record NoticeResponse(
        String key,
        NoticeType type,
        String title,
        LocalDate date,
        @JsonFormat(pattern = "HH:mm") LocalTime time,
        boolean overdue,
        boolean read) {

    public static NoticeResponse from(Notice notice, boolean read) {
        return new NoticeResponse(
                notice.key(),
                notice.type(),
                notice.title(),
                notice.date(),
                notice.time(),
                notice.overdue(),
                read);
    }
}
