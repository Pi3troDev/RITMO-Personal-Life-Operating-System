package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.finance.service.FinanceGoalService;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/** Metas financeiras ainda não alcançadas, com prazo chegando (até 30 dias) ou vencido. */
@Service
public class FinanceGoalNoticeService implements NoticeSource {

    static final int DAYS_AHEAD = 30;

    private final FinanceGoalService goals;

    public FinanceGoalNoticeService(FinanceGoalService goals) {
        this.goals = goals;
    }

    @Override
    public Set<NoticeType> types() {
        return Set.of(NoticeType.FINANCE_GOAL);
    }

    @Override
    public List<Notice> find(NoticeContext context) {
        return goals.list(context.userId()).stream()
                .filter(goal -> goal.progress() < 100
                        && goal.targetDate() != null
                        && !goal.targetDate().isAfter(context.today().plusDays(DAYS_AHEAD)))
                .map(goal -> Deadlines.notice(
                        NoticeType.FINANCE_GOAL, goal.id(), goal.name(), goal.targetDate(), context.today()))
                .toList();
    }
}
