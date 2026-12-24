package br.com.pietroalves.dev.ritmo.spiritual;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class SpiritualApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/spiritual";

    private ResultActions call(TestSession session, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header("Authorization", session.bearer()));
    }

    private ResultActions send(TestSession session, MockHttpServletRequestBuilder request, String body)
            throws Exception {
        return call(session, request.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String createdId(TestSession session, String path, String body) throws Exception {
        String response = send(session, post(BASE + path), body)
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    @Test
    void marksChaptersAndFollowsTheReadingPlan() throws Exception {
        TestSession user = registerUser();

        call(user, put(BASE + "/bible/JHN/chapters/3")).andExpect(status().isNoContent());
        call(user, put(BASE + "/bible/JHN/chapters/3")).andExpect(status().isNoContent());
        call(user, put(BASE + "/bible/JUD")).andExpect(status().isNoContent());
        String target = LocalDate.now().plusDays(30).toString();
        send(user, put(BASE + "/bible/plan"), "{\"scope\":\"new_testament\",\"targetDate\":\"%s\"}".formatted(target))
                .andExpect(status().isNoContent());

        call(user, get(BASE + "/bible"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.books.length()").value(2))
                .andExpect(jsonPath("$.books[?(@.book=='JHN')].chapters[0]").value(3))
                .andExpect(jsonPath("$.chaptersToday").value(2))
                .andExpect(jsonPath("$.plan.totalChapters").value(260))
                .andExpect(jsonPath("$.plan.readChapters").value(2))
                .andExpect(jsonPath("$.plan.chaptersPerDay").isNumber());

        call(user, delete(BASE + "/bible/JHN/chapters/3")).andExpect(status().isNoContent());
        call(user, delete(BASE + "/bible/JUD")).andExpect(status().isNoContent());
        call(user, delete(BASE + "/bible/plan")).andExpect(status().isNoContent());
        call(user, get(BASE + "/bible"))
                .andExpect(jsonPath("$.books.length()").value(0))
                .andExpect(jsonPath("$.plan").isEmpty());

        call(user, put(BASE + "/bible/XXX/chapters/1")).andExpect(status().isNotFound());
        call(user, put(BASE + "/bible/JUD/chapters/2")).andExpect(status().isNotFound());
        send(user, put(BASE + "/bible/plan"), "{\"scope\":\"bible\",\"targetDate\":\"2001-01-01\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void registersPrayersAndTheTestimony() throws Exception {
        TestSession user = registerUser();
        String id = createdId(user, "/prayer-requests", "{\"title\":\"Família\"}");
        createdId(user, "/prayer-logs", "{\"minutes\":15,\"requestId\":\"%s\"}".formatted(id));

        send(user, put(BASE + "/prayer-requests/" + id),
                        "{\"title\":\"Família\",\"status\":\"answered\",\"testimony\":\"Reconciliação.\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("answered"))
                .andExpect(jsonPath("$.answeredOn").isNotEmpty());

        call(user, delete(BASE + "/prayer-requests/" + id)).andExpect(status().isNoContent());
        call(user, get(BASE + "/prayer-logs"))
                .andExpect(jsonPath("$[0].minutes").value(15))
                .andExpect(jsonPath("$[0].requestId").isEmpty());
        send(user, post(BASE + "/prayer-logs"), "{\"date\":\"2999-01-01\"}").andExpect(status().isBadRequest());
    }

    @Test
    void registersAFastAndEndsIt() throws Exception {
        TestSession user = registerUser();
        String id = createdId(user, "/fasts", "{\"type\":\"Parcial\",\"purpose\":\"Buscar direção\"}");

        send(user, post(BASE + "/fasts"), "{\"type\":\"Outro\"}").andExpect(status().isConflict());
        call(user, post(BASE + "/fasts/" + id + "/end"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.endedAt").isNotEmpty());
        call(user, post(BASE + "/fasts/" + id + "/end")).andExpect(status().isConflict());
        send(user, put(BASE + "/fasts/" + id),
                        "{\"type\":\"Parcial\",\"startedAt\":\"2026-01-02T10:00:00Z\","
                                + "\"endedAt\":\"2026-01-01T10:00:00Z\"}")
                .andExpect(status().isBadRequest());
        call(user, get(BASE + "/fasts")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void keepsDevotionalsVersesAndGratitude() throws Exception {
        TestSession user = registerUser();
        String day = BASE + "/devotionals/2026-01-10";

        send(user, put(day), "{\"passage\":\"Salmos 23\"}").andExpect(status().isOk());
        send(user, put(day), "{\"passage\":\"Salmos 23\",\"message\":\"Descanso.\"}").andExpect(status().isOk());
        call(user, get(BASE + "/devotionals"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].message").value("Descanso."));
        send(user, put(day), "{\"passage\":\"  \"}").andExpect(status().isBadRequest());
        send(user, put(BASE + "/devotionals/2999-01-01"), "{\"passage\":\"x\"}").andExpect(status().isBadRequest());

        String verse = createdId(user, "/verses", "{\"reference\":\"João 3:16\",\"text\":\"Digitado.\"}");
        send(user, put(BASE + "/verses/" + verse), "{\"reference\":\"João 3:16\",\"text\":\"Corrigido.\"}")
                .andExpect(jsonPath("$.text").value("Corrigido."));
        send(user, post(BASE + "/verses"), "{\"reference\":\"x\",\"text\":\"\"}").andExpect(status().isBadRequest());

        String entry = createdId(user, "/journal", "{\"text\":\"Pela saúde.\"}");
        send(user, put(BASE + "/journal/" + entry), "{\"text\":\"Pela casa.\"}")
                .andExpect(jsonPath("$.text").value("Pela casa."));
        call(user, delete(BASE + "/journal/" + entry)).andExpect(status().isNoContent());
        call(user, delete(BASE + "/verses/" + verse)).andExpect(status().isNoContent());
        call(user, delete(day)).andExpect(status().isNoContent());
        call(user, get(day)).andExpect(status().isNotFound());
    }

    @Test
    void hidesEverythingFromOtherPeople() throws Exception {
        TestSession owner = registerUser();
        TestSession stranger = registerUser();
        call(owner, put(BASE + "/bible/JHN/chapters/1")).andExpect(status().isNoContent());
        send(owner, put(BASE + "/bible/plan"),
                        "{\"scope\":\"bible\",\"targetDate\":\"%s\"}".formatted(LocalDate.now().plusDays(9)))
                .andExpect(status().isNoContent());
        String prayer = createdId(owner, "/prayer-requests", "{\"title\":\"Particular\"}");
        String log = createdId(owner, "/prayer-logs", "{\"note\":\"Particular\"}");
        String fast = createdId(owner, "/fasts", "{\"type\":\"Particular\"}");
        String verse = createdId(owner, "/verses", "{\"reference\":\"Rm 8\",\"text\":\"Particular\"}");
        String entry = createdId(owner, "/journal", "{\"text\":\"Particular\"}");
        send(owner, put(BASE + "/devotionals/2026-01-10"), "{\"passage\":\"Particular\"}")
                .andExpect(status().isOk());

        call(stranger, get(BASE + "/bible"))
                .andExpect(jsonPath("$.books.length()").value(0))
                .andExpect(jsonPath("$.plan").isEmpty());
        call(stranger, delete(BASE + "/bible/JHN/chapters/1")).andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/bible/JHN")).andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/bible/plan")).andExpect(status().isNotFound());

        for (String list : new String[] {
            "/prayer-requests", "/prayer-logs", "/fasts", "/devotionals", "/verses", "/journal"
        }) {
            call(stranger, get(BASE + list)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
            mvc.perform(get(BASE + list)).andExpect(status().isUnauthorized());
        }

        send(stranger, put(BASE + "/prayer-requests/" + prayer), "{\"title\":\"x\"}").andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/prayer-requests/" + prayer)).andExpect(status().isNotFound());
        send(stranger, post(BASE + "/prayer-logs"), "{\"requestId\":\"%s\"}".formatted(prayer))
                .andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/prayer-logs/" + log)).andExpect(status().isNotFound());
        send(stranger, put(BASE + "/fasts/" + fast), "{\"type\":\"x\"}").andExpect(status().isNotFound());
        call(stranger, post(BASE + "/fasts/" + fast + "/end")).andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/fasts/" + fast)).andExpect(status().isNotFound());
        call(stranger, get(BASE + "/devotionals/2026-01-10")).andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/devotionals/2026-01-10")).andExpect(status().isNotFound());
        send(stranger, put(BASE + "/verses/" + verse), "{\"reference\":\"x\",\"text\":\"x\"}")
                .andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/verses/" + verse)).andExpect(status().isNotFound());
        send(stranger, put(BASE + "/journal/" + entry), "{\"text\":\"x\"}").andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/journal/" + entry)).andExpect(status().isNotFound());

        mvc.perform(get(BASE + "/bible")).andExpect(status().isUnauthorized());
        call(owner, get(BASE + "/prayer-requests")).andExpect(jsonPath("$[0].title").value("Particular"));
    }
}
