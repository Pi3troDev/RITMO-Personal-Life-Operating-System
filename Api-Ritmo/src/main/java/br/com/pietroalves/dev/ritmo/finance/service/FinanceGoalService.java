package br.com.pietroalves.dev.ritmo.finance.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.finance.dto.AccountResponse;
import br.com.pietroalves.dev.ritmo.finance.dto.FinanceGoalRequest;
import br.com.pietroalves.dev.ritmo.finance.dto.FinanceGoalResponse;
import br.com.pietroalves.dev.ritmo.finance.model.FinanceGoal;
import br.com.pietroalves.dev.ritmo.finance.model.GoalPlan;
import br.com.pietroalves.dev.ritmo.finance.repository.FinanceGoalRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** As metas: quanto guardar, até quando e quanto falta. */
@Service
public class FinanceGoalService {

    static final int MAX_PER_USER = 30;

    private final FinanceGoalRepository goals;
    private final AccountService accounts;
    private final FinanceCalendar calendar;

    public FinanceGoalService(FinanceGoalRepository goals, AccountService accounts, FinanceCalendar calendar) {
        this.goals = goals;
        this.accounts = accounts;
        this.calendar = calendar;
    }

    @Transactional(readOnly = true)
    public List<FinanceGoalResponse> list(UUID userId) {
        return respond(userId, goals.findByUserIdOrderByCreatedAtAscIdAsc(userId));
    }

    @Transactional
    public FinanceGoalResponse create(UUID userId, FinanceGoalRequest request) {
        if (goals.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " metas.");
        }
        FinanceGoal goal = new FinanceGoal(userId);
        apply(userId, goal, request);
        return respond(userId, List.of(goals.saveAndFlush(goal))).getFirst();
    }

    @Transactional
    public FinanceGoalResponse update(UUID userId, UUID goalId, FinanceGoalRequest request) {
        FinanceGoal goal = require(userId, goalId);
        apply(userId, goal, request);
        goals.flush();
        return respond(userId, List.of(goal)).getFirst();
    }

    @Transactional
    public void delete(UUID userId, UUID goalId) {
        goals.delete(require(userId, goalId));
    }

    private void apply(UUID userId, FinanceGoal goal, FinanceGoalRequest request) {
        LocalDate date = request.targetDate();
        if (date != null && (date.isBefore(FinanceCalendar.FIRST_DAY) || date.isAfter(FinanceCalendar.LAST_DAY))) {
            throw new InvalidRequestException("O prazo precisa estar entre 2000 e 2100.");
        }
        if (request.accountId() != null) {
            if (!accounts.require(userId, request.accountId()).isReserved()) {
                throw new InvalidRequestException("Ligue a meta a uma reserva ou a um investimento.");
            }
            goals.findByUserIdAndAccountId(userId, request.accountId())
                    .filter(other -> !other.getId().equals(goal.getId()))
                    .ifPresent(other -> {
                        throw new ConflictException("Esta conta já está ligada a outra meta.");
                    });
        }
        goal.change(
                request.name(),
                request.targetCents(),
                date,
                request.accountId(),
                request.savedCents() == null ? 0 : request.savedCents());
    }

    private List<FinanceGoalResponse> respond(UUID userId, List<FinanceGoal> list) {
        Map<UUID, AccountResponse> byId =
                accounts.list(userId).stream().collect(Collectors.toMap(AccountResponse::id, a -> a));
        LocalDate today = calendar.today(userId);
        return list.stream()
                .map(goal -> {
                    long saved = goal.getAccountId() == null
                            ? goal.getSavedCents()
                            : byId.get(goal.getAccountId()).currentValueCents();
                    GoalPlan plan = GoalPlan.of(saved, goal.getTargetCents(), goal.getTargetDate(), today);
                    return FinanceGoalResponse.from(goal, saved, plan);
                })
                .toList();
    }

    private FinanceGoal require(UUID userId, UUID goalId) {
        return goals.findByIdAndUserId(goalId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Meta não encontrada."));
    }
}
