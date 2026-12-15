package br.com.pietroalves.dev.ritmo.english.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.english.dto.LessonRequest;
import br.com.pietroalves.dev.ritmo.english.dto.LessonResponse;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCalendar;
import br.com.pietroalves.dev.ritmo.english.model.EnglishLesson;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishLessonRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O registro de aulas, sempre filtrado pelo dono. */
@Service
public class EnglishLessonService {

    static final int MAX_PER_USER = 500;

    static final int MAX_RANGE_DAYS = 400;

    private final EnglishLessonRepository lessons;
    private final EnglishToday today;

    public EnglishLessonService(EnglishLessonRepository lessons, EnglishToday today) {
        this.lessons = lessons;
        this.today = today;
    }

    /** Sem período, as 100 mais recentes; com período, de 1 a 400 dias. Os mais recentes primeiro. */
    @Transactional(readOnly = true)
    public List<LessonResponse> list(UUID userId, LocalDate from, LocalDate to) {
        if (from == null && to == null) {
            return lessons.findTop100ByUserIdOrderByDayDescCreatedAtDescIdDesc(userId).stream()
                    .map(LessonResponse::from)
                    .toList();
        }
        if (from == null || to == null) {
            throw new InvalidRequestException("Informe o início e o fim do período, ou nenhum dos dois.");
        }
        EnglishCalendar.requirePeriod(from, to, MAX_RANGE_DAYS);
        return lessons.findByUserIdAndDayBetweenOrderByDayDescCreatedAtDescIdDesc(userId, from, to).stream()
                .map(LessonResponse::from)
                .toList();
    }

    @Transactional
    public LessonResponse create(UUID userId, LessonRequest request) {
        if (lessons.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " aulas. Exclua uma para criar outra.");
        }
        today.requireTodayOrBefore(userId, request.date());
        String ref = EnglishLesson.normalizeEventRef(request.eventRef());
        if (ref != null && lessons.existsByUserIdAndEventRefAndDay(userId, ref, request.date())) {
            throw duplicated();
        }
        EnglishLesson lesson = new EnglishLesson(userId);
        lesson.change(request);
        return LessonResponse.from(lessons.saveAndFlush(lesson));
    }

    @Transactional
    public LessonResponse update(UUID userId, UUID lessonId, LessonRequest request) {
        EnglishLesson lesson = require(userId, lessonId);
        today.requireTodayOrBefore(userId, request.date());
        String ref = EnglishLesson.normalizeEventRef(request.eventRef());
        if (ref != null && lessons.existsByUserIdAndEventRefAndDayAndIdNot(userId, ref, request.date(), lessonId)) {
            throw duplicated();
        }
        lesson.change(request);
        lessons.flush(); // uma duplicata que escapou da checagem vira 409 aqui
        return LessonResponse.from(lesson);
    }

    @Transactional
    public void delete(UUID userId, UUID lessonId) {
        lessons.delete(require(userId, lessonId));
    }

    private EnglishLesson require(UUID userId, UUID lessonId) {
        return lessons.findByIdAndUserId(lessonId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Aula não encontrada."));
    }

    private static ConflictException duplicated() {
        return new ConflictException("Essa aula já foi registrada.");
    }
}
