package br.com.pietroalves.dev.ritmo.english.service;

import br.com.pietroalves.dev.ritmo.english.dto.SummaryResponse;
import br.com.pietroalves.dev.ritmo.english.model.CardState;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCalendar;
import br.com.pietroalves.dev.ritmo.english.model.EnglishSettings;
import br.com.pietroalves.dev.ritmo.english.model.PracticeSkill;
import br.com.pietroalves.dev.ritmo.english.model.ReviewDay;
import br.com.pietroalves.dev.ritmo.english.model.WritingEntry;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishCardRepository;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishLessonRepository;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishSettingsRepository;
import br.com.pietroalves.dev.ritmo.english.repository.PracticeLogRepository;
import br.com.pietroalves.dev.ritmo.english.repository.ReviewDayRepository;
import br.com.pietroalves.dev.ritmo.english.repository.WritingEntryRepository;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * O painel do Centro de Inglês: hoje, a semana, a sequência, os cartões e os últimos 84 dias.
 *
 * <p>Os minutos de um dia são a prática, mais as aulas (que contam como "falar"), mais os textos do
 * diário (que contam como "escrever": um minuto a cada 20 palavras, no mínimo um).
 */
@Service
public class EnglishSummaryService {

    /** Doze semanas, o tamanho do mapa de calor da tela. */
    static final int HISTORY_DAYS = 84;

    private final PracticeLogRepository practice;
    private final WritingEntryRepository entries;
    private final EnglishLessonRepository lessons;
    private final ReviewDayRepository reviewDays;
    private final EnglishCardRepository cards;
    private final EnglishSettingsRepository settings;
    private final EnglishToday today;

    public EnglishSummaryService(
            PracticeLogRepository practice,
            WritingEntryRepository entries,
            EnglishLessonRepository lessons,
            ReviewDayRepository reviewDays,
            EnglishCardRepository cards,
            EnglishSettingsRepository settings,
            EnglishToday today) {
        this.practice = practice;
        this.entries = entries;
        this.lessons = lessons;
        this.reviewDays = reviewDays;
        this.cards = cards;
        this.settings = settings;
        this.today = today;
    }

    /** @param date o dia de referência; nulo significa hoje, no fuso do usuário */
    @Transactional(readOnly = true)
    public SummaryResponse summary(UUID userId, LocalDate date) {
        LocalDate day = date == null ? today.of(userId) : EnglishCalendar.requireReasonable(date);
        LocalDate first = day.minusDays(HISTORY_DAYS - 1);
        LocalDate monday = EnglishCalendar.weekStart(day);
        LocalDate sunday = monday.plusDays(6); // a semana pode passar do dia pedido
        LocalDate last = sunday.isAfter(day) ? sunday : day;

        // Minutos por dia e habilidade; aulas e textos entram como falar e escrever.
        Map<LocalDate, Map<PracticeSkill, Long>> bySkill = new HashMap<>();
        for (var row : practice.minutesBySkill(userId, first, last)) {
            add(bySkill, row.getDay(), row.getSkill(), row.getMinutes());
        }
        Map<LocalDate, Long> classMinutes = new HashMap<>();
        for (var row : lessons.minutesByDay(userId, first, last)) {
            classMinutes.put(row.getDay(), row.getMinutes());
            add(bySkill, row.getDay(), PracticeSkill.SPEAKING, row.getMinutes());
        }
        for (var row : entries.wordsByDay(userId, first, last)) {
            add(bySkill, row.getDay(), PracticeSkill.WRITING, WritingEntry.writingMinutes(row.getWordCount()));
        }
        Map<LocalDate, Long> reviews = new HashMap<>();
        for (ReviewDay row : reviewDays.between(userId, first, last)) {
            reviews.put(row.getId().day(), row.getReviews());
        }

        List<SummaryResponse.Day> days = first.datesUntil(day.plusDays(1))
                .map(d -> new SummaryResponse.Day(d, total(bySkill, d), reviews.getOrDefault(d, 0L)))
                .toList();

        return new SummaryResponse(
                day,
                new SummaryResponse.Today(reviews.getOrDefault(day, 0L), total(bySkill, day)),
                week(userId, monday, sunday, bySkill, classMinutes),
                EnglishCalendar.streak(activeDays(userId, day), day),
                cards(userId, day),
                days);
    }

    private SummaryResponse.Week week(
            UUID userId,
            LocalDate monday,
            LocalDate sunday,
            Map<LocalDate, Map<PracticeSkill, Long>> bySkill,
            Map<LocalDate, Long> classMinutes) {
        Map<PracticeSkill, Long> sums = new HashMap<>();
        long classes = 0;
        for (LocalDate d = monday; !d.isAfter(sunday); d = d.plusDays(1)) {
            bySkill.getOrDefault(d, Map.of()).forEach((skill, minutes) -> sums.merge(skill, minutes, Long::sum));
            classes += classMinutes.getOrDefault(d, 0L);
        }
        SummaryResponse.Skills skills = new SummaryResponse.Skills(
                sums.getOrDefault(PracticeSkill.LISTENING, 0L),
                sums.getOrDefault(PracticeSkill.READING, 0L),
                sums.getOrDefault(PracticeSkill.SPEAKING, 0L),
                sums.getOrDefault(PracticeSkill.WRITING, 0L));
        // Sem configurações salvas vale a meta padrão; salvas com meta nula, o usuário a desligou.
        // (Optional.map não serve: ele trataria a meta nula como "sem configurações".)
        Optional<EnglishSettings> saved = settings.findById(userId);
        Integer goal = EnglishSettings.DEFAULT_WEEKLY_GOAL;
        if (saved.isPresent()) {
            goal = saved.get().getWeeklyGoalMinutes();
        }
        long total = skills.listening() + skills.reading() + skills.speaking() + skills.writing();
        return new SummaryResponse.Week(monday, skills, total, goal, classes);
    }

    private SummaryResponse.Cards cards(UUID userId, LocalDate day) {
        long total = cards.countByUserId(userId);
        long fresh = cards.countByUserIdAndReps(userId, 0);
        long mastered = cards.countByUserIdAndIntervalDaysGreaterThanEqual(userId, CardState.MASTERED_AFTER_DAYS);
        return new SummaryResponse.Cards(
                total,
                fresh,
                total - fresh - mastered,
                mastered,
                cards.countByUserIdAndDueOnLessThanEqual(userId, day));
    }

    /** Os dias, até a data, em que houve revisão, prática, aula ou texto. */
    private Set<LocalDate> activeDays(UUID userId, LocalDate day) {
        Set<LocalDate> active = new HashSet<>(reviewDays.reviewedDaysUntil(userId, day));
        active.addAll(practice.practicedDaysUntil(userId, day));
        active.addAll(lessons.lessonDaysUntil(userId, day));
        active.addAll(entries.writtenDaysUntil(userId, day));
        return active;
    }

    private static void add(
            Map<LocalDate, Map<PracticeSkill, Long>> bySkill, LocalDate day, PracticeSkill skill, long minutes) {
        bySkill.computeIfAbsent(day, d -> new HashMap<>()).merge(skill, minutes, Long::sum);
    }

    private static long total(Map<LocalDate, Map<PracticeSkill, Long>> bySkill, LocalDate day) {
        return bySkill.getOrDefault(day, Map.of()).values().stream().mapToLong(Long::longValue).sum();
    }
}
