package br.com.pietroalves.dev.ritmo.review.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.PageResponse;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.review.dto.ReviewOverviewResponse;
import br.com.pietroalves.dev.ritmo.review.dto.ReviewResponse;
import br.com.pietroalves.dev.ritmo.review.dto.ReviewSnapshot;
import br.com.pietroalves.dev.ritmo.review.dto.SaveReviewRequest;
import br.com.pietroalves.dev.ritmo.review.model.Review;
import br.com.pietroalves.dev.ritmo.review.model.ReviewPeriod;
import br.com.pietroalves.dev.ritmo.review.model.ReviewType;
import br.com.pietroalves.dev.ritmo.review.repository.ReviewRepository;
import br.com.pietroalves.dev.ritmo.user.model.UserSettings;
import br.com.pietroalves.dev.ritmo.user.repository.UserSettingsRepository;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** As revisões de um usuário: qual é o período, os números dele e a reflexão escrita. */
@Service
public class ReviewService {

    static final LocalDate OLDEST_DAY = LocalDate.of(2000, 1, 1);
    static final int PAGE_SIZE = 12;

    private final ReviewRepository reviews;
    private final ReviewNumbersService numbers;
    private final UserSettingsRepository settings;
    private final UserZone zones;
    private final Clock clock;
    private final JsonMapper json;

    public ReviewService(
            ReviewRepository reviews,
            ReviewNumbersService numbers,
            UserSettingsRepository settings,
            UserZone zones,
            Clock clock,
            JsonMapper json) {
        this.reviews = reviews;
        this.numbers = numbers;
        this.settings = settings;
        this.zones = zones;
        this.clock = clock;
        this.json = json;
    }

    /** O período que contém a data; sem data, o de hoje. */
    @Transactional(readOnly = true)
    public ReviewOverviewResponse overview(UUID userId, ReviewType type, LocalDate date) {
        ZoneId zone = zones.of(userId);
        LocalDate today = LocalDate.now(clock.withZone(zone));
        LocalDate wanted = date == null ? today : date;
        Optional<Review> saved = find(userId, type, wanted, today);
        ReviewPeriod period = saved.map(Review::period).orElseGet(() -> periodOf(userId, type, wanted));
        ReviewSnapshot snapshot = saved.filter(Review::isCompleted)
                .map(this::frozen)
                .orElseGet(() -> snapshot(userId, type, period, today, zone));
        return response(userId, type, period, today, snapshot, saved.orElse(null));
    }

    /** Grava a reflexão do período. Editar uma revisão já concluída mantém os números congelados. */
    @Transactional
    public ReviewOverviewResponse save(UUID userId, ReviewType type, LocalDate date, SaveReviewRequest request) {
        ZoneId zone = zones.of(userId);
        LocalDate today = LocalDate.now(clock.withZone(zone));
        Review review = find(userId, type, date, today)
                .orElseGet(() -> new Review(userId, type, periodOf(userId, type, date)));
        ReviewPeriod period = review.period();

        review.write(
                clean(request.wentWell()), clean(request.improve()), clean(request.nextFocus()), clock.instant());
        ReviewSnapshot snapshot;
        if (request.complete() && review.isCompleted()) {
            snapshot = frozen(review);
        } else {
            snapshot = snapshot(userId, type, period, today, zone);
            if (request.complete()) {
                review.complete(json.writeValueAsString(snapshot), clock.instant());
            } else {
                review.reopen();
            }
        }
        return response(userId, type, period, today, snapshot, reviews.saveAndFlush(review));
    }

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> history(UUID userId, ReviewType type, int page) {
        return PageResponse.of(
                reviews.findByUserIdAndTypeOrderByPeriodStartDesc(userId, type, PageRequest.of(page, PAGE_SIZE)),
                ReviewResponse::from);
    }

    @Transactional
    public void delete(UUID userId, UUID reviewId) {
        reviews.delete(reviews.findByIdAndUserId(reviewId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Revisão não encontrada.")));
    }

    /**
     * A revisão salva do período da data. A data igual ao início de uma revisão a encontra mesmo que o primeiro
     * dia da semana do perfil tenha mudado depois.
     */
    private Optional<Review> find(UUID userId, ReviewType type, LocalDate date, LocalDate today) {
        if (date.isBefore(OLDEST_DAY) || date.isAfter(today.plusDays(31))) {
            throw new InvalidRequestException("Data fora do intervalo permitido.");
        }
        Optional<Review> exact = reviews.findByUserIdAndTypeAndPeriodStart(userId, type, date);
        if (exact.isPresent()) {
            return exact;
        }
        ReviewPeriod period = periodOf(userId, type, date);
        if (period.start().isAfter(today)) {
            throw new InvalidRequestException("Este período ainda não começou.");
        }
        return reviews.findByUserIdAndTypeAndPeriodStart(userId, type, period.start());
    }

    private ReviewPeriod periodOf(UUID userId, ReviewType type, LocalDate date) {
        // No perfil, 0 é domingo; no Java, domingo é 7.
        int chosen = settings.findById(userId).map(UserSettings::getWeekStartsOn).orElse((short) 1);
        return ReviewPeriod.containing(type, date, DayOfWeek.of(chosen == 0 ? 7 : chosen));
    }

    private ReviewSnapshot snapshot(
            UUID userId, ReviewType type, ReviewPeriod period, LocalDate today, ZoneId zone) {
        ReviewPeriod previous = period.previous(type, today);
        return new ReviewSnapshot(
                numbers.of(userId, period.until(today), zone),
                numbers.of(userId, previous, zone),
                previous.start(),
                previous.end(),
                period.isRunning(today));
    }

    private ReviewSnapshot frozen(Review review) {
        return json.readValue(review.getMetrics(), ReviewSnapshot.class);
    }

    private ReviewOverviewResponse response(
            UUID userId,
            ReviewType type,
            ReviewPeriod period,
            LocalDate today,
            ReviewSnapshot snapshot,
            Review review) {
        // Só o período imediatamente anterior: um foco antigo já não é "o combinado para agora".
        LocalDate end = period.start().minusDays(1);
        LocalDate from = type == ReviewType.WEEKLY ? end.minusDays(6) : end.withDayOfMonth(1);
        String focus = reviews
                .findFirstByUserIdAndTypeAndPeriodEndBetweenOrderByPeriodStartDesc(userId, type, from, end)
                .map(Review::getNextFocus)
                .orElse("");
        return new ReviewOverviewResponse(
                type,
                period.start(),
                period.end(),
                today,
                snapshot,
                review == null ? null : ReviewResponse.from(review),
                focus);
    }

    private static String clean(String text) {
        return text == null ? "" : text.strip();
    }
}
