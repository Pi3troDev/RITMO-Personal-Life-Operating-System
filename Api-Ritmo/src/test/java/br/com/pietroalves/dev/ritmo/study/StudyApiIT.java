package br.com.pietroalves.dev.ritmo.study;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Estudos contra o banco de verdade. O fuso padrão do usuário é o de São Paulo. */
class StudyApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/studies";
    private static final String TRACKS = BASE + "/tracks";
    private static final String TOPICS = BASE + "/topics";
    private static final String SESSIONS = BASE + "/sessions";

    private final LocalDate today = LocalDate.now(ZoneId.of("America/Sao_Paulo"));

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions fetch(TestSession user, String path) throws Exception {
        return mvc.perform(get(path).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private ResultActions read(TestSession user, String path) throws Exception {
        return fetch(user, path).andExpect(status().isOk());
    }

    private ResultActions remove(TestSession user, String path) throws Exception {
        return mvc.perform(delete(path).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private String created(TestSession user, String path, String json) throws Exception {
        String body = send(user, post(path), json)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private String track(TestSession user, String extra) throws Exception {
        return created(user, TRACKS, "{\"name\":\"Java\"" + extra + "}");
    }

    private String topic(TestSession user, String trackId, String extra) throws Exception {
        return created(user, TRACKS + "/" + trackId + "/topics", "{\"title\":\"Streams\"" + extra + "}");
    }

    private static String sessionJson(LocalDate date, int minutes, String extra) {
        return "{\"date\":\"" + date + "\",\"minutes\":" + minutes + ",\"title\":\"Estudei\"" + extra + "}";
    }

    private String session(TestSession user, LocalDate date, int minutes, String extra) throws Exception {
        return created(user, SESSIONS, sessionJson(date, minutes, extra));
    }

    private static String link(String field, String id) {
        return ",\"" + field + "\":\"" + id + "\"";
    }

    private static String period(LocalDate from, LocalDate to) {
        return SESSIONS + "?from=" + from + "&to=" + to;
    }

    private long rows(String table, TestSession user) {
        return jdbc.queryForObject(
                "select count(*) from " + table + " where user_id = ?", Long.class, UUID.fromString(user.userId()));
    }

    @Test
    void createsEditsAndSumsUpATrack() throws Exception {
        TestSession me = registerUser();
        send(me, post(TRACKS), "{\"name\":\"  Java \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Java"))
                .andExpect(jsonPath("$.description").isEmpty())
                .andExpect(jsonPath("$.color").value("jade"))
                .andExpect(jsonPath("$.status").value("active"))
                .andExpect(jsonPath("$.goalId").isEmpty())
                .andExpect(jsonPath("$.weeklyTargetMinutes").isEmpty())
                .andExpect(jsonPath("$.minutesTotal").value(0))
                .andExpect(jsonPath("$.topicsTotal").value(0))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
        String id = JsonPath.read(
                read(me, TRACKS).andReturn().getResponse().getContentAsString(), "$[0].id");

        topic(me, id, "");
        topic(me, id, ",\"status\":\"done\"");
        session(me, today, 50, link("trackId", id));
        session(me, today.minusDays(30), 20, link("trackId", id));

        send(me, put(TRACKS + "/" + id),
                        "{\"name\":\"Java 21\",\"color\":\"sky\",\"description\":\"Records\","
                                + "\"weeklyTargetMinutes\":300,\"status\":\"paused\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Java 21"))
                .andExpect(jsonPath("$.color").value("sky"))
                .andExpect(jsonPath("$.status").value("paused"))
                .andExpect(jsonPath("$.weeklyTargetMinutes").value(300))
                .andExpect(jsonPath("$.minutesTotal").value(70))
                .andExpect(jsonPath("$.minutesThisWeek").value(50))
                .andExpect(jsonPath("$.topicsTotal").value(2))
                .andExpect(jsonPath("$.topicsDone").value(1));
        // A semana é a da data pedida.
        read(me, TRACKS + "?date=" + today.minusDays(30))
                .andExpect(jsonPath("$[0].minutesThisWeek").value(20))
                .andExpect(jsonPath("$[0].minutesTotal").value(70));
    }

    @Test
    void linksATrackToMyGoalAndSurvivesTheGoal() throws Exception {
        TestSession me = registerUser();
        String goal = created(me, "/api/v1/goals",
                "{\"name\":\"Emprego\",\"category\":\"professional\",\"icon\":\"code\",\"progressMode\":\"manual\"}");
        String id = track(me, link("goalId", goal));
        read(me, TRACKS).andExpect(jsonPath("$[0].goalId").value(goal));

        remove(me, "/api/v1/goals/" + goal).andExpect(status().isNoContent());

        read(me, TRACKS).andExpect(jsonPath("$[0].id").value(id)).andExpect(jsonPath("$[0].goalId").isEmpty());
    }

    @Test
    void movesTopicsThroughTheirStates() throws Exception {
        TestSession me = registerUser();
        String java = track(me, "");
        String english = track(me, "");
        send(me, post(TRACKS + "/" + java + "/topics"),
                        "{\"title\":\"Streams\",\"plannedFor\":\"2026-05-01\",\"link\":\"https://dev.java/learn\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.trackId").value(java))
                .andExpect(jsonPath("$.status").value("planned"))
                .andExpect(jsonPath("$.plannedFor").value("2026-05-01"))
                .andExpect(jsonPath("$.link").value("https://dev.java/learn"))
                .andExpect(jsonPath("$.completedAt").isEmpty());
        String id = JsonPath.read(
                read(me, TOPICS).andReturn().getResponse().getContentAsString(), "$[0].id");
        topic(me, english, "");

        read(me, TOPICS).andExpect(jsonPath("$.length()").value(2));
        read(me, TOPICS + "?trackId=" + java).andExpect(jsonPath("$.length()").value(1));
        send(me, put(TOPICS + "/" + id), "{\"title\":\"Streams\",\"status\":\"done\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedAt").isNotEmpty())
                // PUT substitui tudo: o que não veio some.
                .andExpect(jsonPath("$.plannedFor").isEmpty())
                .andExpect(jsonPath("$.link").isEmpty());
        send(me, put(TOPICS + "/" + id), "{\"title\":\"Streams\",\"status\":\"studying\"}")
                .andExpect(jsonPath("$.completedAt").isEmpty());
    }

    @Test
    void aSessionStartsTheTopicAndInheritsItsTrack() throws Exception {
        TestSession me = registerUser();
        String java = track(me, "");
        String other = track(me, "");
        String streams = topic(me, java, "");

        String id = session(me, today, 45, link("topicId", streams));
        read(me, period(today, today))
                .andExpect(jsonPath("$[0].trackId").value(java))
                .andExpect(jsonPath("$[0].topicId").value(streams))
                .andExpect(jsonPath("$[0].notes").value(""));
        read(me, TOPICS).andExpect(jsonPath("$[0].status").value("studying"));

        // Corrigir a sessão não reabre o que o usuário voltou para "planejado".
        send(me, put(TOPICS + "/" + streams), "{\"title\":\"Streams\"}").andExpect(status().isOk());
        send(me, put(SESSIONS + "/" + id), sessionJson(today, 60, link("topicId", streams) + ",\"notes\":\"ok\""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.minutes").value(60))
                .andExpect(jsonPath("$.notes").value("ok"));
        read(me, TOPICS).andExpect(jsonPath("$[0].status").value("planned"));

        send(me, post(SESSIONS), sessionJson(today, 10, link("trackId", other) + link("topicId", streams)))
                .andExpect(status().isBadRequest());
        send(me, post(SESSIONS), sessionJson(today, 10, link("trackId", java) + link("topicId", streams)))
                .andExpect(status().isCreated());
        read(me, TOPICS).andExpect(jsonPath("$[0].status").value("studying"));

        // PUT sem os vínculos solta a sessão.
        send(me, put(SESSIONS + "/" + id), sessionJson(today, 60, ""))
                .andExpect(jsonPath("$.trackId").isEmpty())
                .andExpect(jsonPath("$.topicId").isEmpty());
        remove(me, SESSIONS + "/" + id).andExpect(status().isNoContent());
        read(me, period(today, today)).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void deletingATopicOrATrackKeepsTheSessions() throws Exception {
        TestSession me = registerUser();
        String java = track(me, "");
        String streams = topic(me, java, "");
        String records = topic(me, java, "");
        session(me, today, 30, link("topicId", streams));
        session(me, today.minusDays(1), 30, link("topicId", records));

        remove(me, TOPICS + "/" + streams).andExpect(status().isNoContent());
        // Mais recentes primeiro.
        read(me, period(today.minusDays(1), today))
                .andExpect(jsonPath("$[0].date").value(today.toString()))
                .andExpect(jsonPath("$[0].topicId").isEmpty())
                .andExpect(jsonPath("$[0].trackId").value(java))
                .andExpect(jsonPath("$[1].topicId").value(records));

        remove(me, TRACKS + "/" + java).andExpect(status().isNoContent());
        read(me, TRACKS).andExpect(jsonPath("$").isEmpty());
        read(me, TOPICS).andExpect(jsonPath("$").isEmpty());
        read(me, period(today.minusDays(1), today))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].trackId").isEmpty())
                .andExpect(jsonPath("$[1].topicId").isEmpty());
    }

    @Test
    void summarizesTheDayTheWeekAndTheStreak() throws Exception {
        TestSession me = registerUser();
        String java = track(me, ",\"weeklyTargetMinutes\":300");
        track(me, ",\"weeklyTargetMinutes\":120");
        track(me, ",\"weeklyTargetMinutes\":999,\"status\":\"paused\"");
        track(me, "");
        LocalDate wednesday = LocalDate.of(2025, 3, 12);
        session(me, wednesday.minusDays(3), 7, ""); // domingo da semana anterior
        session(me, wednesday.minusDays(2), 30, "");
        session(me, wednesday.minusDays(1), 10, "");
        session(me, wednesday, 40, "");
        session(me, wednesday, 5, "");
        session(me, wednesday.plusDays(4), 20, ""); // domingo da mesma semana
        session(me, wednesday.plusDays(5), 100, "");

        String overdue = topic(me, java, ",\"plannedFor\":\"2025-03-01\"");
        String forToday = topic(me, java, ",\"plannedFor\":\"" + wednesday + "\"");
        String studying = topic(me, java, ",\"status\":\"studying\"");
        topic(me, java, ",\"plannedFor\":\"2025-03-20\"");
        topic(me, java, "");
        topic(me, java, ",\"status\":\"done\",\"plannedFor\":\"2025-03-01\"");

        read(me, BASE + "/summary?date=" + wednesday)
                .andExpect(jsonPath("$.date").value("2025-03-12"))
                .andExpect(jsonPath("$.minutesToday").value(45))
                .andExpect(jsonPath("$.minutesThisWeek").value(105))
                .andExpect(jsonPath("$.weeklyTargetMinutes").value(420))
                .andExpect(jsonPath("$.streakDays").value(4))
                .andExpect(jsonPath("$.days.length()").value(84))
                .andExpect(jsonPath("$.days[0].date").value("2024-12-19"))
                .andExpect(jsonPath("$.days[0].minutes").value(0))
                .andExpect(jsonPath("$.days[82].minutes").value(10))
                .andExpect(jsonPath("$.days[83].date").value("2025-03-12"))
                .andExpect(jsonPath("$.days[83].minutes").value(45))
                .andExpect(jsonPath("$.sessionsToday.length()").value(2))
                .andExpect(jsonPath("$.plannedTopics.length()").value(3))
                .andExpect(jsonPath("$.plannedTopics[0].id").value(overdue))
                .andExpect(jsonPath("$.plannedTopics[1].id").value(forToday))
                .andExpect(jsonPath("$.plannedTopics[2].id").value(studying));
        // Sem sessão no dia, a sequência ainda conta até a véspera; um dia depois, acabou.
        read(me, BASE + "/summary?date=" + wednesday.plusDays(1))
                .andExpect(jsonPath("$.minutesToday").value(0))
                .andExpect(jsonPath("$.streakDays").value(4));
        read(me, BASE + "/summary?date=" + wednesday.plusDays(2)).andExpect(jsonPath("$.streakDays").value(0));
        read(me, BASE + "/summary").andExpect(jsonPath("$.date").value(today.toString()));
    }

    @Test
    void refusesBadInput() throws Exception {
        TestSession me = registerUser();
        String java = track(me, "");
        String topics = TRACKS + "/" + java + "/topics";

        for (String body : new String[] {
            "{}",
            "{\"name\":\" \"}",
            "{\"name\":\"" + "a".repeat(121) + "\"}",
            "{\"name\":\"a\",\"description\":\"" + "a".repeat(2001) + "\"}",
            "{\"name\":\"a\",\"color\":\"black\"}",
            "{\"name\":\"a\",\"status\":\"archived\"}",
            "{\"name\":\"a\",\"weeklyTargetMinutes\":0}",
            "{\"name\":\"a\",\"weeklyTargetMinutes\":10081}",
            "{\"name\":\"a\",\"userId\":\"" + me.userId() + "\"}"
        }) {
            send(me, post(TRACKS), body).andExpect(status().isBadRequest());
        }
        for (String body : new String[] {
            "{\"title\":\"\"}",
            "{\"title\":\"" + "a".repeat(201) + "\"}",
            "{\"title\":\"a\",\"status\":\"paused\"}",
            "{\"title\":\"a\",\"link\":\"javascript:alert(1)\"}",
            "{\"title\":\"a\",\"link\":\"https://a.dev/" + "a".repeat(500) + "\"}",
            "{\"title\":\"a\",\"plannedFor\":\"9999-01-01\"}",
            "{\"title\":\"a\",\"completedAt\":\"2026-01-01T00:00:00Z\"}"
        }) {
            send(me, post(topics), body).andExpect(status().isBadRequest());
        }
        for (String body : new String[] {
            sessionJson(today, 0, ""),
            sessionJson(today, 1441, ""),
            sessionJson(today.plusDays(1), 10, ""),
            sessionJson(LocalDate.of(1999, 12, 31), 10, ""),
            sessionJson(today, 10, ",\"notes\":\"" + "a".repeat(4001) + "\""),
            sessionJson(today, 10, ",\"extra\":1"),
            "{\"date\":\"" + today + "\",\"minutes\":10}",
            "{\"minutes\":10,\"title\":\"a\"}",
            "{\"date\":\"" + today + "\",\"title\":\"a\"}"
        }) {
            send(me, post(SESSIONS), body).andExpect(status().isBadRequest());
        }
        fetch(me, period(today, today.minusDays(1))).andExpect(status().isBadRequest());
        fetch(me, period(today.minusDays(400), today)).andExpect(status().isBadRequest());
        fetch(me, period(LocalDate.of(1999, 1, 1), today)).andExpect(status().isBadRequest());
        fetch(me, SESSIONS + "?from=" + today).andExpect(status().isBadRequest());
        fetch(me, BASE + "/summary?date=ontem").andExpect(status().isBadRequest());
        fetch(me, BASE + "/summary?date=9999-12-31").andExpect(status().isBadRequest());
        fetch(me, TRACKS + "?date=1900-01-01").andExpect(status().isBadRequest());
        read(me, period(today.minusDays(399), today)).andExpect(jsonPath("$").isEmpty());
        read(me, TOPICS).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get(TRACKS)).andExpect(status().isUnauthorized());
        mvc.perform(get(BASE + "/summary")).andExpect(status().isUnauthorized());
    }

    @Test
    void limitsTracksPerAccountAndTopicsPerTrack() throws Exception {
        TestSession me = registerUser();
        String first = track(me, "");
        for (int i = 1; i < 50; i++) {
            track(me, "");
        }
        send(me, post(TRACKS), "{\"name\":\"a mais\"}").andExpect(status().isConflict());

        jdbc.update(
                "insert into study_topics (user_id, track_id, title, status) "
                        + "select ?, ?, 'x', 'planned' from generate_series(1, 199)",
                UUID.fromString(me.userId()),
                UUID.fromString(first));
        topic(me, first, "");
        send(me, post(TRACKS + "/" + first + "/topics"), "{\"title\":\"a mais\"}").andExpect(status().isConflict());
    }

    @Test
    void limitsSessionsPerAccountAndDay() throws Exception {
        TestSession me = registerUser();
        LocalDate yesterday = today.minusDays(1);
        jdbc.update(
                "insert into study_sessions (user_id, day, minutes, title) "
                        + "select ?, ?, 1, 'x' from generate_series(1, 49)",
                UUID.fromString(me.userId()),
                today);
        String full = session(me, today, 1, "");
        send(me, post(SESSIONS), sessionJson(today, 1, "")).andExpect(status().isConflict());

        // O limite é de cada data e de cada conta.
        String moved = session(me, yesterday, 1, "");
        session(registerUser(), today, 1, "");

        // Mudar outra sessão para o dia cheio não passa; editar uma que já está nele, sim.
        send(me, put(SESSIONS + "/" + moved), sessionJson(today, 1, "")).andExpect(status().isConflict());
        read(me, period(yesterday, yesterday)).andExpect(jsonPath("$[0].id").value(moved));
        send(me, put(SESSIONS + "/" + full), sessionJson(today, 90, "")).andExpect(status().isOk());

        // Tirar uma sessão do dia abre a vaga.
        send(me, put(SESSIONS + "/" + full), sessionJson(yesterday, 90, "")).andExpect(status().isOk());
        send(me, put(SESSIONS + "/" + moved), sessionJson(today, 1, "")).andExpect(status().isOk());
    }

    @Test
    void onlyActiveTracksPutTopicsInTheSummary() throws Exception {
        TestSession me = registerUser();
        String active = track(me, "");
        String paused = track(me, ",\"status\":\"paused\"");
        String completed = track(me, ",\"status\":\"completed\"");
        String mine = topic(me, active, ",\"status\":\"studying\"");
        topic(me, paused, ",\"status\":\"studying\"");
        topic(me, completed, ",\"plannedFor\":\"" + today + "\"");

        read(me, BASE + "/summary")
                .andExpect(jsonPath("$.plannedTopics.length()").value(1))
                .andExpect(jsonPath("$.plannedTopics[0].id").value(mine));
        // Só o resumo filtra: a lista de tópicos continua completa.
        read(me, TOPICS).andExpect(jsonPath("$.length()").value(3));

        send(me, put(TRACKS + "/" + paused), "{\"name\":\"Java\"}").andExpect(status().isOk());
        read(me, BASE + "/summary").andExpect(jsonPath("$.plannedTopics.length()").value(2));
    }

    @Test
    void nobodyElseCanSeeOrTouchMyStudies() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String goal = created(me, "/api/v1/goals",
                "{\"name\":\"Meu\",\"category\":\"personal\",\"icon\":\"code\",\"progressMode\":\"manual\"}");
        String java = track(me, ",\"weeklyTargetMinutes\":100");
        String streams = topic(me, java, ",\"status\":\"studying\"");
        String id = session(me, today, 30, link("topicId", streams));
        String theirs = track(other, "");

        read(other, TRACKS).andExpect(jsonPath("$.length()").value(1));
        read(other, TRACKS).andExpect(jsonPath("$[0].minutesTotal").value(0));
        read(other, TOPICS).andExpect(jsonPath("$").isEmpty());
        read(other, period(today, today)).andExpect(jsonPath("$").isEmpty());
        read(other, BASE + "/summary")
                .andExpect(jsonPath("$.minutesToday").value(0))
                .andExpect(jsonPath("$.weeklyTargetMinutes").value(0))
                .andExpect(jsonPath("$.streakDays").value(0))
                .andExpect(jsonPath("$.plannedTopics").isEmpty());

        fetch(other, TOPICS + "?trackId=" + java).andExpect(status().isNotFound());
        send(other, put(TRACKS + "/" + java), "{\"name\":\"Roubada\"}").andExpect(status().isNotFound());
        remove(other, TRACKS + "/" + java).andExpect(status().isNotFound());
        send(other, post(TRACKS + "/" + java + "/topics"), "{\"title\":\"x\"}").andExpect(status().isNotFound());
        send(other, put(TOPICS + "/" + streams), "{\"title\":\"x\"}").andExpect(status().isNotFound());
        remove(other, TOPICS + "/" + streams).andExpect(status().isNotFound());
        send(other, put(SESSIONS + "/" + id), sessionJson(today, 1, "")).andExpect(status().isNotFound());
        remove(other, SESSIONS + "/" + id).andExpect(status().isNotFound());
        // Nem pendurar o que é dele no que é meu.
        send(other, post(SESSIONS), sessionJson(today, 1, link("trackId", java))).andExpect(status().isNotFound());
        send(other, post(SESSIONS), sessionJson(today, 1, link("topicId", streams)))
                .andExpect(status().isNotFound());
        send(other, post(SESSIONS), sessionJson(today, 1, link("trackId", theirs) + link("topicId", streams)))
                .andExpect(status().isNotFound());
        send(other, post(TRACKS), "{\"name\":\"a\"" + link("goalId", goal) + "}").andExpect(status().isNotFound());
        send(other, put(TRACKS + "/" + theirs), "{\"name\":\"a\"" + link("goalId", goal) + "}")
                .andExpect(status().isNotFound());

        read(me, TRACKS)
                .andExpect(jsonPath("$[0].name").value("Java"))
                .andExpect(jsonPath("$[0].minutesTotal").value(30));
        read(me, TOPICS).andExpect(jsonPath("$[0].title").value("Streams"));
    }

    @Test
    void deletingTheAccountErasesEverything() throws Exception {
        TestSession me = registerUser();
        String goal = created(me, "/api/v1/goals",
                "{\"name\":\"Meu\",\"category\":\"personal\",\"icon\":\"code\",\"progressMode\":\"manual\"}");
        String java = track(me, link("goalId", goal));
        session(me, today, 30, link("topicId", topic(me, java, "")));

        send(me, delete("/api/v1/users/me"), "{\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isNoContent());

        assertThat(rows("study_tracks", me)).isZero();
        assertThat(rows("study_topics", me)).isZero();
        assertThat(rows("study_sessions", me)).isZero();
    }
}
