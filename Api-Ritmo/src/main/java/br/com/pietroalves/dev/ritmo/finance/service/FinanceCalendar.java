package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/** As datas do módulo: "hoje" no fuso do usuário e os limites aceitos. */
@Component
public class FinanceCalendar {

    static final LocalDate FIRST_DAY = LocalDate.of(2000, 1, 1);
    static final LocalDate LAST_DAY = LocalDate.of(2100, 12, 31);
    private static final Pattern MONTH = Pattern.compile("\\d{4}-\\d{2}");

    private final UserZone zones;
    private final Clock clock;

    public FinanceCalendar(UserZone zones, Clock clock) {
        this.zones = zones;
        this.clock = clock;
    }

    LocalDate today(UUID userId) {
        return LocalDate.now(clock.withZone(zones.of(userId)));
    }

    Instant now() {
        return clock.instant();
    }

    /** O mês {@code AAAA-MM} informado; nulo vale o mês atual do usuário. */
    YearMonth month(UUID userId, String text) {
        if (text == null) {
            return YearMonth.from(today(userId));
        }
        if (MONTH.matcher(text).matches()) {
            try {
                YearMonth month = YearMonth.parse(text);
                if (!month.atDay(1).isBefore(FIRST_DAY) && !month.atDay(1).isAfter(LAST_DAY)) {
                    return month;
                }
            } catch (DateTimeException impossibleMonth) {
                throw new InvalidRequestException("Mês inválido.");
            }
        }
        throw new InvalidRequestException("Mês inválido.");
    }
}
