package br.com.pietroalves.dev.ritmo.english;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Date;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** O resumo contra o banco de verdade, com dados de todas as fontes. */
class EnglishSummaryApiIT extends EnglishApiTest {

    private final LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));

    private long inWeek(LocalDate day, long minutes) {
        return !day.isBefore(monday) && !day.isAfter(monday.plusDays(6)) ? minutes : 0;
    }

    @Test
    void anEmptyAccountHasZerosAndEightyFourDays() throws Exception {
        TestSession me = registerUser();

        read(me, SUMMARY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(today.toString()))
                .andExpect(jsonPath("$.today.reviews").value(0))
                .andExpect(jsonPath("$.today.minutes").value(0))
                .andExpect(jsonPath("$.week.start").value(monday.toString()))
                .andExpect(jsonPath("$.week.minutesBySkill.listening").value(0))
                .andExpect(jsonPath("$.week.minutesBySkill.reading").value(0))
                .andExpect(jsonPath("$.week.minutesBySkill.speaking").value(0))
                .andExpect(jsonPath("$.week.minutesBySkill.writing").value(0))
                .andExpect(jsonPath("$.week.totalMinutes").value(0))
                .andExpect(jsonPath("$.week.goalMinutes").value(150))
                .andExpect(jsonPath("$.week.classMinutes").value(0))
                .andExpect(jsonPath("$.streak").value(0))
                .andExpect(jsonPath("$.cards.total").value(0))
                .andExpect(jsonPath("$.cards.new").value(0))
                .andExpect(jsonPath("$.cards.learning").value(0))
                .andExpect(jsonPath("$.cards.mastered").value(0))
                .andExpect(jsonPath("$.cards.dueToday").value(0))
                .andExpect(jsonPath("$.days.length()").value(84))
                .andExpect(jsonPath("$.days[0].date").value(today.minusDays(83).toString()))
                .andExpect(jsonPath("$.days[83].date").value(today.toString()))
                .andExpect(jsonPath("$.days[83].minutes").value(0))
                .andExpect(jsonPath("$.days[83].reviews").value(0));
    }

    @Test
    void bringsTogetherPracticeClassesWritingReviewsAndCards() throws Exception {
        TestSession me = registerUser();
        LocalDate yesterday = today.minusDays(1);
        LocalDate twoDaysAgo = today.minusDays(2);

        practice(me, today, "listening", 30);
        practice(me, yesterday, "reading", 40);
        practice(me, twoDaysAgo, "reading", 5);
        // Pulou o dia today-3: a sequência para aqui.
        practice(me, today.minusDays(4), "reading", 99);
        idOf(me, CLASSES, "{\"date\":\"" + today + "\",\"title\":\"Aula\",\"minutes\":50}");
        // 45 palavras = 2 minutos de escrita; 5 palavras = 1 minuto.
        idOf(me, ENTRIES, "{\"date\":\"" + today + "\",\"text\":\"" + words(45) + "\"}");
        idOf(me, ENTRIES, "{\"date\":\"" + today + "\",\"text\":\"" + words(5) + "\"}");

        String fresh = card(me, "fresh");
        String learning = card(me, "learning");
        String mastered = card(me, "mastered");
        String missed = card(me, "missed");
        review(me, learning, today, "good");
        review(me, missed, today, "again");
        jdbc.update("update english_cards set interval_days = 30, reps = 5, due_on = ? where id = ?",
                Date.valueOf(today.plusDays(30)), UUID.fromString(mastered));
        review(me, mastered, yesterday, "good"); // interval 30 -> 75, vira revisão de ontem

        var summary = read(me, SUMMARY).andExpect(status().isOk());

        long reading = inWeek(yesterday, 40) + inWeek(twoDaysAgo, 5);
        long listening = 30;
        long speaking = 50;
        long writing = 3;
        summary.andExpect(jsonPath("$.today.reviews").value(2))
                .andExpect(jsonPath("$.today.minutes").value(30 + 50 + 3))
                .andExpect(jsonPath("$.week.minutesBySkill.listening").value(listening))
                .andExpect(jsonPath("$.week.minutesBySkill.reading").value(reading))
                .andExpect(jsonPath("$.week.minutesBySkill.speaking").value(speaking))
                .andExpect(jsonPath("$.week.minutesBySkill.writing").value(writing))
                .andExpect(jsonPath("$.week.totalMinutes").value(listening + reading + speaking + writing))
                .andExpect(jsonPath("$.week.classMinutes").value(50))
                .andExpect(jsonPath("$.streak").value(3))
                .andExpect(jsonPath("$.cards.total").value(4))
                .andExpect(jsonPath("$.cards.new").value(2)) // fresh e missed (errou: reps 0)
                .andExpect(jsonPath("$.cards.learning").value(1))
                .andExpect(jsonPath("$.cards.mastered").value(1))
                .andExpect(jsonPath("$.cards.dueToday").value(2)) // fresh e missed
                .andExpect(jsonPath("$.days[83].minutes").value(83))
                .andExpect(jsonPath("$.days[83].reviews").value(2))
                .andExpect(jsonPath("$.days[82].date").value(yesterday.toString()))
                .andExpect(jsonPath("$.days[82].minutes").value(40))
                .andExpect(jsonPath("$.days[82].reviews").value(1))
                .andExpect(jsonPath("$.days[81].minutes").value(5))
                .andExpect(jsonPath("$.days[80].minutes").value(0))
                .andExpect(jsonPath("$.days[79].minutes").value(99));
        // O mesmo resumo visto de ontem: a sequência termina ontem e hoje não aparece.
        read(me, SUMMARY + "?date=" + yesterday)
                .andExpect(jsonPath("$.date").value(yesterday.toString()))
                .andExpect(jsonPath("$.today.minutes").value(40))
                .andExpect(jsonPath("$.today.reviews").value(1))
                .andExpect(jsonPath("$.streak").value(2))
                .andExpect(jsonPath("$.days[83].date").value(yesterday.toString()));
    }

    @Test
    void anEmptyTodayDoesNotBreakTheStreakAndAReviewAloneCounts() throws Exception {
        TestSession me = registerUser();
        String id = card(me, "alone");
        review(me, id, today.minusDays(1), "good");
        practice(me, today.minusDays(2), "writing", 10);

        read(me, SUMMARY).andExpect(jsonPath("$.streak").value(2)).andExpect(jsonPath("$.today.minutes").value(0));
    }

    @Test
    void theGoalFollowsTheSettings() throws Exception {
        TestSession me = registerUser();

        replace(me, SETTINGS, settings(240, "a2", "b2"))
                .andExpect(status().isOk());
        read(me, SUMMARY).andExpect(jsonPath("$.week.goalMinutes").value(240));

        replace(me, SETTINGS, settings(null, "a2", "b2"))
                .andExpect(status().isOk());
        read(me, SUMMARY).andExpect(jsonPath("$.week.goalMinutes").value((Object) null));
    }

    @Test
    void theWeekRunsFromMondayToSunday() throws Exception {
        TestSession me = registerUser();
        LocalDate lastWeek = monday.minusDays(1); // domingo anterior
        LocalDate sunday = monday.plusDays(6);
        // Um dia qualquer da semana passada e o domingo desta semana.
        practice(me, lastWeek, "reading", 60);
        jdbc.update("insert into english_practice (user_id, day, skill, minutes) values (?, ?, 'reading', 7)",
                UUID.fromString(me.userId()), Date.valueOf(sunday));

        // Visto do domingo, a semana inteira conta; visto do domingo anterior, só ele.
        read(me, SUMMARY + "?date=" + sunday)
                .andExpect(jsonPath("$.week.start").value(monday.toString()))
                .andExpect(jsonPath("$.week.minutesBySkill.reading").value(7))
                .andExpect(jsonPath("$.today.minutes").value(7));
        read(me, SUMMARY + "?date=" + lastWeek)
                .andExpect(jsonPath("$.week.start").value(monday.minusDays(7).toString()))
                .andExpect(jsonPath("$.week.minutesBySkill.reading").value(60));
        // Visto da segunda, a semana ainda inclui o domingo que vem (dados futuros, se existirem).
        read(me, SUMMARY + "?date=" + monday)
                .andExpect(jsonPath("$.week.minutesBySkill.reading").value(7))
                .andExpect(jsonPath("$.today.minutes").value(0));
    }

    @Test
    void refusesABadDate() throws Exception {
        TestSession me = registerUser();

        read(me, SUMMARY + "?date=ontem").andExpect(status().isBadRequest());
        read(me, SUMMARY + "?date=+999999999-01-01").andExpect(status().isBadRequest());
        read(me, SUMMARY + "?date=1990-01-01").andExpect(status().isBadRequest());
    }

    @Test
    void usersNeverSeeEachOthersNumbers() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        practice(me, today, "reading", 50);
        review(me, card(me, "mine"), today, "good");

        read(other, SUMMARY)
                .andExpect(jsonPath("$.today.minutes").value(0))
                .andExpect(jsonPath("$.today.reviews").value(0))
                .andExpect(jsonPath("$.cards.total").value(0))
                .andExpect(jsonPath("$.streak").value(0));
    }
}
