package br.com.pietroalves.dev.ritmo.notification.dto;

import br.com.pietroalves.dev.ritmo.notification.model.NotificationPreferences;
import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalTime;

/** As preferências em vigor (as salvas ou os padrões). */
public record PreferencesResponse(
        boolean tasks,
        boolean events,
        boolean english,
        boolean habits,
        boolean bills,
        boolean goals,
        boolean financeGoals,
        @JsonFormat(pattern = "HH:mm") LocalTime dayStart) {

    public static PreferencesResponse from(NotificationPreferences p) {
        return new PreferencesResponse(
                p.isTasks(),
                p.isEvents(),
                p.isEnglish(),
                p.isHabits(),
                p.isBills(),
                p.isGoals(),
                p.isFinanceGoals(),
                p.getDayStart());
    }
}
