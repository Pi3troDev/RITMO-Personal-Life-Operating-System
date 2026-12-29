package br.com.pietroalves.dev.ritmo.notification.service;

import br.com.pietroalves.dev.ritmo.habit.service.HabitService;
import br.com.pietroalves.dev.ritmo.notification.model.Notice;
import br.com.pietroalves.dev.ritmo.notification.model.NoticeType;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/** Hábitos previstos para hoje e ainda sem registro. */
@Service
public class HabitNoticeService implements NoticeSource {

    private final HabitService habits;

    public HabitNoticeService(HabitService habits) {
        this.habits = habits;
    }

    @Override
    public Set<NoticeType> types() {
        return Set.of(NoticeType.HABIT);
    }

    @Override
    public List<Notice> find(NoticeContext context) {
        if (!context.dayStarted()) {
            return List.of();
        }
        return habits.forDay(context.userId(), context.today()).stream()
                .filter(habit -> habit.status() == null)
                .map(habit -> new Notice(
                        NoticeType.HABIT,
                        habit.id().toString(),
                        context.today().toString(),
                        habit.name(),
                        context.today(),
                        null,
                        false))
                .toList();
    }
}
