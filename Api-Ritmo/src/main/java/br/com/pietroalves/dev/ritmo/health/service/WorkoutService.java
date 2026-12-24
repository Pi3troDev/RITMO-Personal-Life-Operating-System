package br.com.pietroalves.dev.ritmo.health.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.health.dto.PlanDayRequest;
import br.com.pietroalves.dev.ritmo.health.dto.PlanDayResponse;
import br.com.pietroalves.dev.ritmo.health.dto.WorkoutRequest;
import br.com.pietroalves.dev.ritmo.health.dto.WorkoutResponse;
import br.com.pietroalves.dev.ritmo.health.model.WorkoutLog;
import br.com.pietroalves.dev.ritmo.health.repository.WorkoutLogRepository;
import br.com.pietroalves.dev.ritmo.health.repository.WorkoutPlanDayRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * O plano de treino da semana e os treinos feitos. Tudo é filtrado pelo id do dono: o que é de outra
 * pessoa é tratado como inexistente.
 */
@Service
public class WorkoutService {

    static final int MAX_PER_DAY = 10;

    private final WorkoutPlanDayRepository plan;
    private final WorkoutLogRepository logs;
    private final HealthCalendar calendar;

    public WorkoutService(WorkoutPlanDayRepository plan, WorkoutLogRepository logs, HealthCalendar calendar) {
        this.plan = plan;
        this.logs = logs;
        this.calendar = calendar;
    }

    @Transactional(readOnly = true)
    public List<PlanDayResponse> plan(UUID userId) {
        return plan.findByUserIdOrderByWeekday(userId).stream().map(PlanDayResponse::from).toList();
    }

    @Transactional
    public PlanDayResponse savePlanDay(UUID userId, int weekday, PlanDayRequest request) {
        requireWeekday(weekday);
        String title = request.title().strip();
        String details = request.details() == null ? "" : request.details().strip();
        plan.upsert(userId, weekday, title, request.type().value(), details);
        return new PlanDayResponse(weekday, title, request.type(), details);
    }

    @Transactional
    public void deletePlanDay(UUID userId, int weekday) {
        requireWeekday(weekday);
        plan.delete(plan.findByUserIdAndWeekday(userId, weekday)
                .orElseThrow(() -> new ResourceNotFoundException("Não há treino planejado nesse dia.")));
    }

    @Transactional
    public WorkoutResponse create(UUID userId, WorkoutRequest request) {
        LocalDate date = calendar.resolve(userId, request.date());
        requireRoom(userId, date);
        WorkoutLog log = new WorkoutLog(userId);
        apply(log, date, request);
        return WorkoutResponse.from(logs.save(log));
    }

    /** Substitui o registro inteiro. Sem data, mantém a que já tinha. */
    @Transactional
    public WorkoutResponse update(UUID userId, UUID id, WorkoutRequest request) {
        WorkoutLog log = require(userId, id);
        LocalDate date = log.getDoneOn();
        if (request.date() != null && !request.date().equals(date)) {
            date = calendar.resolve(userId, request.date());
            requireRoom(userId, date);
        }
        apply(log, date, request);
        return WorkoutResponse.from(log);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        logs.delete(require(userId, id));
    }

    private static void apply(WorkoutLog log, LocalDate date, WorkoutRequest request) {
        log.change(
                date,
                request.type(),
                request.title(),
                request.durationMinutes(),
                request.distanceMeters(),
                request.effort(),
                request.notes());
    }

    private WorkoutLog require(UUID userId, UUID id) {
        return logs.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Treino não encontrado."));
    }

    private void requireRoom(UUID userId, LocalDate date) {
        if (logs.countByUserIdAndDoneOn(userId, date) >= MAX_PER_DAY) {
            throw new ConflictException("Limite de " + MAX_PER_DAY + " treinos no mesmo dia.");
        }
    }

    private static void requireWeekday(int weekday) {
        if (weekday < 1 || weekday > 7) {
            throw new ResourceNotFoundException("Dia da semana inexistente.");
        }
    }
}
