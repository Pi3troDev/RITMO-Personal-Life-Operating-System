package br.com.pietroalves.dev.ritmo.notification.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalTime;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Quais avisos a pessoa quer receber. Sem linha no banco, valem os padrões (tudo ligado). */
@Entity
@Table(name = "notification_preferences")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NotificationPreferences {

    @Id
    private UUID userId;

    private boolean tasks = true;
    private boolean events = true;
    private boolean english = true;
    private boolean habits = true;
    private boolean bills = true;
    private boolean goals = true;
    private boolean financeGoals = true;

    /** A partir de que horário aparecem os lembretes do dia (hábitos e tarefas de hoje). */
    private LocalTime dayStart = LocalTime.MIDNIGHT;

    public NotificationPreferences(UUID userId) {
        this.userId = userId;
    }

    /** Substitui todas as escolhas. */
    public void change(
            boolean newTasks,
            boolean newEvents,
            boolean newEnglish,
            boolean newHabits,
            boolean newBills,
            boolean newGoals,
            boolean newFinanceGoals,
            LocalTime newDayStart) {
        this.tasks = newTasks;
        this.events = newEvents;
        this.english = newEnglish;
        this.habits = newHabits;
        this.bills = newBills;
        this.goals = newGoals;
        this.financeGoals = newFinanceGoals;
        this.dayStart = newDayStart;
    }

    /** Se a pessoa quer receber este tipo de aviso. */
    public boolean wants(NoticeType type) {
        return switch (type) {
            case TASK -> tasks;
            case EVENT -> events;
            case ENGLISH -> english;
            case HABIT -> habits;
            case BILL -> bills;
            case GOAL -> goals;
            case FINANCE_GOAL -> financeGoals;
        };
    }
}
