package br.com.pietroalves.dev.ritmo.english.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.english.dto.PracticeRequest;
import br.com.pietroalves.dev.ritmo.english.dto.PracticeResponse;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCalendar;
import br.com.pietroalves.dev.ritmo.english.model.PracticeLog;
import br.com.pietroalves.dev.ritmo.english.repository.PracticeLogRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os registros de prática, sempre filtrados pelo dono. */
@Service
public class EnglishPracticeService {

    static final int MAX_PER_DAY = 60;

    /** Pouco mais de um ano, como nos registros de hábitos e de estudos. */
    static final int MAX_RANGE_DAYS = 400;

    private final PracticeLogRepository practice;
    private final EnglishToday today;

    public EnglishPracticeService(PracticeLogRepository practice, EnglishToday today) {
        this.practice = practice;
        this.today = today;
    }

    @Transactional(readOnly = true)
    public List<PracticeResponse> list(UUID userId, LocalDate from, LocalDate to) {
        EnglishCalendar.requirePeriod(from, to, MAX_RANGE_DAYS);
        return practice.findByUserIdAndDayBetweenOrderByDayDescCreatedAtDescIdDesc(userId, from, to).stream()
                .map(PracticeResponse::from)
                .toList();
    }

    @Transactional
    public PracticeResponse create(UUID userId, PracticeRequest request) {
        PracticeLog log = new PracticeLog(userId);
        apply(userId, log, request);
        return PracticeResponse.from(practice.saveAndFlush(log));
    }

    @Transactional
    public PracticeResponse update(UUID userId, UUID logId, PracticeRequest request) {
        PracticeLog log = require(userId, logId);
        apply(userId, log, request);
        return PracticeResponse.from(log);
    }

    @Transactional
    public void delete(UUID userId, UUID logId) {
        practice.delete(require(userId, logId));
    }

    /** Confere a data e o limite do dia antes de gravar. */
    private void apply(UUID userId, PracticeLog log, PracticeRequest request) {
        today.requireTodayOrBefore(userId, request.date());
        // Só conta quando o registro entra num dia: ao criar, ou ao mudar o dia de um que já existe.
        if (!request.date().equals(log.getDay())
                && practice.countByUserIdAndDay(userId, request.date()) >= MAX_PER_DAY) {
            throw new ConflictException("Limite de " + MAX_PER_DAY + " práticas por dia.");
        }
        log.change(request);
    }

    private PracticeLog require(UUID userId, UUID logId) {
        return practice.findByIdAndUserId(logId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Prática não encontrada."));
    }
}
