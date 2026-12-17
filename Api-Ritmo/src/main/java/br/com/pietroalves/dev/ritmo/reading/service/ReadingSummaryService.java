package br.com.pietroalves.dev.ritmo.reading.service;

import br.com.pietroalves.dev.ritmo.reading.dto.ReadingSummaryResponse;
import br.com.pietroalves.dev.ritmo.reading.model.BookStatus;
import br.com.pietroalves.dev.ritmo.reading.model.ReadingLog;
import br.com.pietroalves.dev.ritmo.reading.model.ReadingPace;
import br.com.pietroalves.dev.ritmo.reading.repository.BookRepository;
import br.com.pietroalves.dev.ritmo.reading.repository.ReadingLogRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os números da leitura do usuário, contados no fuso dele. */
@Service
public class ReadingSummaryService {

    private static final int DAYS_SHOWN = 14;

    private final BookRepository books;
    private final ReadingLogRepository logs;
    private final UserZone zones;
    private final Clock clock;

    public ReadingSummaryService(BookRepository books, ReadingLogRepository logs, UserZone zones, Clock clock) {
        this.books = books;
        this.logs = logs;
        this.zones = zones;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ReadingSummaryResponse summary(UUID userId) {
        LocalDate today = LocalDate.now(clock.withZone(zones.of(userId)));
        LocalDate from = today.minusDays(DAYS_SHOWN - 1L);
        Map<LocalDate, Integer> pages = logs.findByUserIdAndReadOnGreaterThanEqual(userId, from).stream()
                .collect(Collectors.groupingBy(ReadingLog::getReadOn, Collectors.summingInt(ReadingLog::pages)));
        List<ReadingSummaryResponse.Day> days = IntStream.range(0, DAYS_SHOWN)
                .mapToObj(from::plusDays)
                .map(date -> new ReadingSummaryResponse.Day(date, pages.getOrDefault(date, 0)))
                .toList();
        int lastSeven = days.stream().skip(DAYS_SHOWN - 7L).mapToInt(ReadingSummaryResponse.Day::pages).sum();
        int finishedThisYear = (int) books.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .filter(book -> book.getStatus() == BookStatus.FINISHED
                        && book.getFinishedOn() != null
                        && book.getFinishedOn().getYear() == today.getYear())
                .count();
        return new ReadingSummaryResponse(
                pages.getOrDefault(today, 0),
                lastSeven,
                ReadingPace.streak(new HashSet<>(logs.readDays(userId)), today),
                finishedThisYear,
                days);
    }
}
