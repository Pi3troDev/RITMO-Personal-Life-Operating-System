package br.com.pietroalves.dev.ritmo.agenda;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Agenda de ponta a ponta. Datas de 2030: terça 2030-03-05 é um dia qualquer; o fuso padrão do usuário é
 * America/Sao_Paulo (UTC-3), então 12:00Z = 09:00 local.
 */
class AgendaApiIT extends IntegrationTest {

    private static final String EVENT = """
            {"title":"%s","start":"%s","end":"%s","recurrence":%s}""";

    private static String event(String title, String start, String end) {
        return EVENT.formatted(title, start, end, "null");
    }

    private ResultActions send(TestSession user, String method, String path, String body) throws Exception {
        var request = switch (method) {
            case "POST" -> post(path);
            case "PUT" -> put(path);
            default -> throw new IllegalArgumentException(method);
        };
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private String createEvent(TestSession user, String body) throws Exception {
        String response = send(user, "POST", "/api/v1/events", body)
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    private ResultActions agenda(TestSession user, String from, String to) throws Exception {
        return mvc.perform(get("/api/v1/agenda")
                .param("from", from)
                .param("to", to)
                .header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    @Test
    void createsReadsEditsAndDeletesAnEvent() throws Exception {
        TestSession me = registerUser();

        String created = send(me, "POST", "/api/v1/events", """
                {"title":" Dentista ","start":"2030-03-05T12:00:00Z","end":"2030-03-05T13:00:00Z",
                 "location":"Clínica","reminderMinutes":30}""")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Dentista"))
                .andExpect(jsonPath("$.status").value("scheduled"))
                .andExpect(jsonPath("$.allDay").value(false))
                .andExpect(jsonPath("$.reminderMinutes").value(30))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String id = JsonPath.read(created, "$.id");

        mvc.perform(get("/api/v1/events/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.location").value("Clínica"));

        send(me, "PUT", "/api/v1/events/" + id, """
                {"title":"Dentista (remarcado)","start":"2030-03-05T14:00:00Z","end":"2030-03-05T15:00:00Z",
                 "status":"done"}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Dentista (remarcado)"))
                .andExpect(jsonPath("$.status").value("done"))
                .andExpect(jsonPath("$.location").doesNotExist());

        mvc.perform(delete("/api/v1/events/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/events/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNotFound());
    }

    @Test
    void aWeekdaySeriesAppearsOncePerWeekdayInTheAgenda() throws Exception {
        TestSession me = registerUser();
        // Segunda 2030-03-04, 09:00 locais.
        createEvent(me, EVENT.formatted("Daily", "2030-03-04T12:00:00Z", "2030-03-04T12:30:00Z",
                "\"FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR\""));

        agenda(me, "2030-03-04", "2030-03-10")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5))
                .andExpect(jsonPath("$[0].kind").value("event"))
                .andExpect(jsonPath("$[0].recurring").value(true))
                .andExpect(jsonPath("$[0].start").value("2030-03-04T12:00:00Z"))
                .andExpect(jsonPath("$[4].start").value("2030-03-08T12:00:00Z"))
                .andExpect(jsonPath("$[0].recurrence").value("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"));
        // Na semana seguinte ela continua; na anterior (antes do início) não existe.
        agenda(me, "2030-03-11", "2030-03-17").andExpect(jsonPath("$.length()").value(5));
        agenda(me, "2030-02-25", "2030-03-03").andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void scheduledTasksAppearAndOverlapsAreFlagged() throws Exception {
        TestSession me = registerUser();
        createEvent(me, event("Reunião", "2030-03-05T12:00:00Z", "2030-03-05T13:00:00Z"));
        send(me, "POST", "/api/v1/tasks", """
                {"title":"Estudar","scheduledStart":"2030-03-05T12:30:00Z","estimateMinutes":60}""")
                .andExpect(status().isCreated());
        send(me, "POST", "/api/v1/tasks", """
                {"title":"Sem horário"}""").andExpect(status().isCreated());

        agenda(me, "2030-03-05", "2030-03-05")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].kind").value("event"))
                .andExpect(jsonPath("$[0].conflict").value(true))
                .andExpect(jsonPath("$[1].kind").value("task"))
                .andExpect(jsonPath("$[1].title").value("Estudar"))
                .andExpect(jsonPath("$[1].end").value("2030-03-05T13:30:00Z"))
                .andExpect(jsonPath("$[1].conflict").value(true));
    }

    @Test
    void rejectsInvalidEvents() throws Exception {
        TestSession me = registerUser();

        send(me, "POST", "/api/v1/events", event("X", "2030-03-05T13:00:00Z", "2030-03-05T12:00:00Z"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("O término precisa ser depois do início."));
        send(me, "POST", "/api/v1/events", EVENT.formatted("X", "2030-03-05T12:00:00Z", "2030-03-05T13:00:00Z",
                "\"FREQ=MONTHLY\"")).andExpect(status().isBadRequest());
        send(me, "POST", "/api/v1/events", """
                {"title":"","start":"2030-03-05T12:00:00Z","end":"2030-03-05T13:00:00Z","reminderMinutes":-5}""")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists())
                .andExpect(jsonPath("$.errors.reminderMinutes").exists());
        send(me, "POST", "/api/v1/events", """
                {"title":"X","start":"2030-03-05T12:00:00Z","end":"2030-03-05T13:00:00Z","goalId":"abc"}""")
                .andExpect(status().isBadRequest()); // campo desconhecido é recusado
        send(me, "POST", "/api/v1/events", """
                {"title":"X","start":"ontem","end":"2030-03-05T13:00:00Z"}""").andExpect(status().isBadRequest());
    }

    @Test
    void rejectsAnAreaThatIsNotMine() throws Exception {
        TestSession me = registerUser();

        send(me, "POST", "/api/v1/events", """
                {"title":"X","start":"2030-03-05T12:00:00Z","end":"2030-03-05T13:00:00Z","areaId":"%s"}"""
                .formatted(UUID.randomUUID())).andExpect(status().isNotFound());
    }

    @Test
    void otherUsersCannotSeeChangeOrDeleteMyEventsNorSeeThemInTheAgenda() throws Exception {
        TestSession owner = registerUser();
        TestSession intruder = registerUser();
        String id = createEvent(owner, event("Secreto", "2030-03-05T12:00:00Z", "2030-03-05T13:00:00Z"));

        mvc.perform(get("/api/v1/events/" + id).header(HttpHeaders.AUTHORIZATION, intruder.bearer()))
                .andExpect(status().isNotFound());
        send(intruder, "PUT", "/api/v1/events/" + id, event("Hack", "2030-03-05T12:00:00Z", "2030-03-05T13:00:00Z"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/events/" + id).header(HttpHeaders.AUTHORIZATION, intruder.bearer()))
                .andExpect(status().isNotFound());
        agenda(intruder, "2030-03-05", "2030-03-05").andExpect(jsonPath("$.length()").value(0));

        agenda(owner, "2030-03-05", "2030-03-05")
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Secreto"));
    }

    @Test
    void validatesThePeriodOfTheAgenda() throws Exception {
        TestSession me = registerUser();

        agenda(me, "2030-03-10", "2030-03-01").andExpect(status().isBadRequest());
        agenda(me, "2030-01-01", "2030-12-31").andExpect(status().isBadRequest());
        agenda(me, "ontem", "hoje").andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/agenda").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get("/api/v1/agenda").param("from", "2030-03-05").param("to", "2030-03-05"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/events").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }
}
