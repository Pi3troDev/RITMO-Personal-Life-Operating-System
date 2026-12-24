package br.com.pietroalves.dev.ritmo.spiritual.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.spiritual.dto.BiblePlanResponse;
import br.com.pietroalves.dev.ritmo.spiritual.dto.BiblePlanUpsertRequest;
import br.com.pietroalves.dev.ritmo.spiritual.dto.BibleProgressResponse;
import br.com.pietroalves.dev.ritmo.spiritual.model.BibleBook;
import br.com.pietroalves.dev.ritmo.spiritual.model.BibleChapter;
import br.com.pietroalves.dev.ritmo.spiritual.model.BiblePlan;
import br.com.pietroalves.dev.ritmo.spiritual.model.PlanPace;
import br.com.pietroalves.dev.ritmo.spiritual.repository.BibleChapterRepository;
import br.com.pietroalves.dev.ritmo.spiritual.repository.BiblePlanRepository;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Capítulos lidos e a meta de leitura. Tudo é filtrado pelo id do dono. */
@Service
public class BibleService {

    static final int MAX_PLAN_YEARS = 10;

    private final BibleChapterRepository chapters;
    private final BiblePlanRepository plans;
    private final SpiritualDates dates;

    public BibleService(BibleChapterRepository chapters, BiblePlanRepository plans, SpiritualDates dates) {
        this.chapters = chapters;
        this.plans = plans;
        this.dates = dates;
    }

    @Transactional(readOnly = true)
    public BibleProgressResponse progress(UUID userId) {
        LocalDate today = dates.today(userId);
        List<BibleChapter> read = chapters.findByUserIdOrderByBookAscChapterAsc(userId);
        Map<String, List<Integer>> byBook = read.stream()
                .collect(Collectors.groupingBy(
                        BibleChapter::getBook,
                        LinkedHashMap::new,
                        Collectors.mapping(BibleChapter::getChapter, Collectors.toList())));
        List<BibleProgressResponse.BookRead> books = byBook.entrySet().stream()
                .map(e -> new BibleProgressResponse.BookRead(e.getKey(), e.getValue()))
                .toList();
        int chaptersToday =
                (int) read.stream().filter(c -> c.getReadOn().equals(today)).count();
        BiblePlanResponse plan = plans.findById(userId)
                .map(p -> withPace(p, byBook, today))
                .orElse(null);
        return new BibleProgressResponse(books, chaptersToday, plan);
    }

    @Transactional
    public void markChapter(UUID userId, String bookCode, int chapter) {
        BibleBook book = require(bookCode, chapter);
        chapters.mark(new BibleChapter(userId, book.code(), chapter, dates.today(userId)));
    }

    @Transactional
    public void unmarkChapter(UUID userId, String bookCode, int chapter) {
        BibleBook book = require(bookCode, chapter);
        if (chapters.deleteByUserIdAndBookAndChapter(userId, book.code(), chapter) == 0) {
            throw new ResourceNotFoundException("Este capítulo não está marcado.");
        }
    }

    /** Marca os capítulos que faltam de um livro. */
    @Transactional
    public void markBook(UUID userId, String bookCode) {
        BibleBook book = require(bookCode);
        LocalDate today = dates.today(userId);
        IntStream.rangeClosed(1, book.chapters())
                .forEach(c -> chapters.mark(new BibleChapter(userId, book.code(), c, today)));
    }

    @Transactional
    public void unmarkBook(UUID userId, String bookCode) {
        BibleBook book = require(bookCode);
        if (chapters.deleteByUserIdAndBook(userId, book.code()) == 0) {
            throw new ResourceNotFoundException("Nenhum capítulo deste livro está marcado.");
        }
    }

    @Transactional
    public void savePlan(UUID userId, BiblePlanUpsertRequest request) {
        LocalDate today = dates.today(userId);
        if (request.targetDate().isBefore(today)
                || request.targetDate().isAfter(today.plusYears(MAX_PLAN_YEARS))) {
            throw new InvalidRequestException("Escolha uma data entre hoje e daqui a 10 anos.");
        }
        BiblePlan plan = plans.findById(userId).orElseGet(() -> new BiblePlan(userId));
        plan.change(request.scope(), request.targetDate());
        plans.save(plan);
    }

    @Transactional
    public void deletePlan(UUID userId) {
        BiblePlan plan = plans.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Não há meta de leitura."));
        plans.delete(plan);
    }

    private static BiblePlanResponse withPace(BiblePlan plan, Map<String, List<Integer>> read, LocalDate today) {
        List<BibleBook> books = BibleBook.in(plan.getScope());
        Set<String> codes = books.stream().map(BibleBook::code).collect(Collectors.toSet());
        int total = books.stream().mapToInt(BibleBook::chapters).sum();
        int done = read.entrySet().stream()
                .filter(e -> codes.contains(e.getKey()))
                .mapToInt(e -> e.getValue().size())
                .sum();
        PlanPace pace = PlanPace.of(total, done, plan.getTargetDate(), today);
        return new BiblePlanResponse(
                plan.getScope(), plan.getTargetDate(), total, done, pace.daysLeft(), pace.chaptersPerDay());
    }

    private static BibleBook require(String code) {
        return BibleBook.byCode(code).orElseThrow(() -> new ResourceNotFoundException("Livro não encontrado."));
    }

    private static BibleBook require(String code, int chapter) {
        BibleBook book = require(code);
        if (chapter < 1 || chapter > book.chapters()) {
            throw new ResourceNotFoundException("Capítulo não encontrado.");
        }
        return book;
    }
}
