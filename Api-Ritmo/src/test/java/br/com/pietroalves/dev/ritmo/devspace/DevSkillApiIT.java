package br.com.pietroalves.dev.ritmo.devspace;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** O mapa de habilidades contra o banco de verdade. */
class DevSkillApiIT extends DevSpaceApiTest {

    private static String skill(String extra, String status) {
        return "{\"area\":\"backend\",\"name\":\" Java \",\"status\":\"" + status + "\"" + extra + "}";
    }

    @Test
    void theServerKeepsTheDateOfWhenItWasLearned() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, SKILLS, skill(",\"catalogKey\":\"java\"", "studying"));
        read(me, SKILLS)
                .andExpect(jsonPath("$[0].name").value("Java"))
                .andExpect(jsonPath("$[0].catalogKey").value("java"))
                .andExpect(jsonPath("$[0].knownAt").doesNotExist());

        replace(me, SKILLS + "/" + id, skill(",\"catalogKey\":\"java\"", "known"))
                .andExpect(jsonPath("$.status").value("known"))
                .andExpect(jsonPath("$.knownAt").isNotEmpty());
        replace(me, SKILLS + "/" + id, skill("", "not_started"))
                .andExpect(jsonPath("$.knownAt").doesNotExist())
                .andExpect(jsonPath("$.catalogKey").doesNotExist());

        remove(me, SKILLS + "/" + id).andExpect(status().isNoContent());
        read(me, SKILLS).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void aCatalogItemAppearsOnlyOncePerUser() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        idOf(me, SKILLS, skill(",\"catalogKey\":\"java\"", "studying"));
        String custom = idOf(me, SKILLS, skill("", "studying"));
        idOf(me, SKILLS, skill("", "studying"));

        create(me, SKILLS, skill(",\"catalogKey\":\"java\"", "known")).andExpect(status().isConflict());
        replace(me, SKILLS + "/" + custom, skill(",\"catalogKey\":\"java\"", "known"))
                .andExpect(status().isConflict());
        idOf(other, SKILLS, skill(",\"catalogKey\":\"java\"", "studying"));
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "{\"area\":\"backend\",\"name\":\"x\"}",
        "{\"area\":\"mobile\",\"name\":\"x\",\"status\":\"known\"}",
        "{\"area\":\"aws\",\"name\":\" \",\"status\":\"known\"}",
        "{\"area\":\"aws\",\"name\":\"a\\u0000b\",\"status\":\"known\"}",
        "{\"area\":\"aws\",\"name\":\"x\",\"status\":\"known\",\"catalogKey\":\"Java Spring\"}",
        "{\"area\":\"aws\",\"name\":\"x\",\"status\":\"known\",\"knownAt\":\"2020-01-01T00:00:00Z\"}"
    })
    void refusesBadInput(String json) throws Exception {
        create(registerUser(), SKILLS, json).andExpect(status().isBadRequest());
    }

    @Test
    void nobodyElseSeesOrTouchesMySkills() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = idOf(me, SKILLS, skill("", "studying"));

        read(other, SKILLS).andExpect(jsonPath("$").isEmpty());
        replace(other, SKILLS + "/" + id, skill("", "known")).andExpect(status().isNotFound());
        remove(other, SKILLS + "/" + id).andExpect(status().isNotFound());
        mvc.perform(get(SKILLS)).andExpect(status().isUnauthorized());
    }
}
