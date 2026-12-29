package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.goal.model.GoalStatus;
import br.com.pietroalves.dev.ritmo.goal.service.GoalService;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/** Objetivos ativos com a data-alvo chegando (até 7 dias) ou vencida. */
@Service
public class GoalNoticeService implements NoticeSource {

    static final int DAYS_AHEAD = 7;

    private final GoalService goals;

    public GoalNoticeService(GoalService goals) {
        this.goals = goals;
    }

    @Override
    public Set<NoticeType> types() {
        return Set.of(NoticeType.GOAL);
    }

    @Override
    public List<Notice> find(NoticeContext context) {
        return goals.list(context.userId()).stream()
                .filter(goal -> goal.status() == GoalStatus.ACTIVE
                        && goal.targetDate() != null
                        && !goal.targetDate().isAfter(context.today().plusDays(DAYS_AHEAD)))
                .map(goal -> Deadlines.notice(
                        NoticeType.GOAL, goal.id(), goal.name(), goal.targetDate(), context.today()))
                .toList();
    }
}
