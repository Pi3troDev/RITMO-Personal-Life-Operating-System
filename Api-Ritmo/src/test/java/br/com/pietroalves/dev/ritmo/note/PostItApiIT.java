package br.com.pietroalves.dev.ritmo.note;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.note.service.PostItService;
import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class PostItApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/post-its";

    private ResultActions create(TestSession user, String json) throws Exception {
        return mvc.perform(post(BASE)
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private String idOf(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private ResultActions list(TestSession user) throws Exception {
        return mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    @Test
    void pinsGoFirstAndOnlyTheOwnerCanTouchThem() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String first = idOf(create(me, "{\"content\":\" Comprar café \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.color").value("amber"))
                .andExpect(jsonPath("$.pinned").value(false)));
        create(me, "{\"content\":\"Ligar\",\"color\":\"pink\"}").andExpect(status().isCreated());

        list(me).andExpect(jsonPath("$[0].content").value("Ligar"))
                .andExpect(jsonPath("$[1].content").value("Comprar café"));

        String pinned = "{\"content\":\"Comprar café\",\"color\":\"sky\",\"pinned\":true}";
        mvc.perform(put(BASE + "/" + first)
                        .header(HttpHeaders.AUTHORIZATION, other.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pinned))
                .andExpect(status().isNotFound());
        mvc.perform(put(BASE + "/" + first)
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pinned))
                .andExpect(status().isOk());
        list(me).andExpect(jsonPath("$[0].id").value(first)).andExpect(jsonPath("$[0].color").value("sky"));
        list(other).andExpect(jsonPath("$.length()").value(0));

        mvc.perform(delete(BASE + "/" + first).header(HttpHeaders.AUTHORIZATION, other.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(delete(BASE + "/" + first).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());
        list(me).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void refusesEmptyTooLongAndTooMany() throws Exception {
        TestSession me = registerUser();
        create(me, "{\"content\":\"   \"}").andExpect(status().isBadRequest());
        create(me, "{\"content\":\"" + "x".repeat(501) + "\"}").andExpect(status().isBadRequest());

        for (int i = 0; i < PostItService.MAX_PER_USER; i++) {
            create(me, "{\"content\":\"n" + i + "\"}").andExpect(status().isCreated());
        }
        create(me, "{\"content\":\"demais\"}").andExpect(status().isConflict());
    }
}
