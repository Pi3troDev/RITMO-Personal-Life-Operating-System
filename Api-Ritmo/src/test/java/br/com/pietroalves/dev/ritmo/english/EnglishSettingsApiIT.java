package br.com.pietroalves.dev.ritmo.english;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Test;

/** Configurações contra o banco de verdade. */
class EnglishSettingsApiIT extends EnglishApiTest {

    private static final String VALID = """
            {"classKeywords":["aula","english"],"weeklyGoalMinutes":200,"level":"b1","targetLevel":"c1",
             "targetDate":"2027-06-30"}""";

    @Test
    void neverSavedReturnsTheDefaults() throws Exception {
        TestSession me = registerUser();

        read(me, SETTINGS)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.classKeywords.length()").value(5))
                .andExpect(jsonPath("$.classKeywords[0]").value("inglês"))
                .andExpect(jsonPath("$.classKeywords[1]").value("ingles"))
                .andExpect(jsonPath("$.classKeywords[2]").value("english"))
                .andExpect(jsonPath("$.classKeywords[3]").value("conversação"))
                .andExpect(jsonPath("$.classKeywords[4]").value("conversation"))
                .andExpect(jsonPath("$.weeklyGoalMinutes").value(150))
                .andExpect(jsonPath("$.level").value("a2"))
                .andExpect(jsonPath("$.targetLevel").value("b2"))
                .andExpect(jsonPath("$.targetDate").value((Object) null));
        // Ler não grava nada.
        assertThat(rows("english_settings", me)).isZero();
    }

    @Test
    void putReplacesEverythingAndGetReturnsIt() throws Exception {
        TestSession me = registerUser();

        replace(me, SETTINGS, VALID)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.classKeywords[0]").value("aula"))
                .andExpect(jsonPath("$.weeklyGoalMinutes").value(200))
                .andExpect(jsonPath("$.level").value("b1"))
                .andExpect(jsonPath("$.targetLevel").value("c1"))
                .andExpect(jsonPath("$.targetDate").value("2027-06-30"));
        read(me, SETTINGS)
                .andExpect(jsonPath("$.classKeywords.length()").value(2))
                .andExpect(jsonPath("$.targetDate").value("2027-06-30"));

        // Segundo PUT: troca tudo, inclusive desligando a meta e a data (nulos).
        replace(me, SETTINGS, settings(null, "a1", "a2"))
                .andExpect(status().isOk());
        read(me, SETTINGS)
                .andExpect(jsonPath("$.classKeywords").isEmpty())
                .andExpect(jsonPath("$.weeklyGoalMinutes").value((Object) null))
                .andExpect(jsonPath("$.level").value("a1"))
                .andExpect(jsonPath("$.targetLevel").value("a2"))
                .andExpect(jsonPath("$.targetDate").value((Object) null));
        assertThat(rows("english_settings", me)).isEqualTo(1);
    }

    @Test
    void keywordsAreTrimmedAndDeduplicatedIgnoringCase() throws Exception {
        TestSession me = registerUser();

        replace(me, SETTINGS, """
                {"classKeywords":[" Inglês ","inglês","ENGLISH","english","aula"],"weeklyGoalMinutes":0,
                 "level":"a2","targetLevel":"b2"}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.classKeywords.length()").value(3))
                .andExpect(jsonPath("$.classKeywords[0]").value("Inglês"))
                .andExpect(jsonPath("$.classKeywords[1]").value("ENGLISH"))
                .andExpect(jsonPath("$.classKeywords[2]").value("aula"))
                .andExpect(jsonPath("$.weeklyGoalMinutes").value(0));
    }

    @Test
    void acceptsTheLimits() throws Exception {
        TestSession me = registerUser();
        String tenKeywords = "\"k1\",\"k2\",\"k3\",\"k4\",\"k5\",\"k6\",\"k7\",\"k8\",\"k9\","
                + "\"" + "k".repeat(40) + "\"";

        replace(me, SETTINGS, "{\"classKeywords\":[" + tenKeywords + "],\"weeklyGoalMinutes\":3000,"
                        + "\"level\":\"c2\",\"targetLevel\":\"c2\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.classKeywords.length()").value(10));
    }

    @Test
    void refusesInvalidSettings() throws Exception {
        TestSession me = registerUser();
        String levels = "\"level\":\"a2\",\"targetLevel\":\"b2\"";

        for (String body : new String[] {
                "{\"weeklyGoalMinutes\":100," + levels + "}",
                "{\"classKeywords\":null," + levels + "}",
                "{\"classKeywords\":[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\",\"7\",\"8\",\"9\",\"10\","
                        + "\"11\"]," + levels + "}",
                "{\"classKeywords\":[\"  \"]," + levels + "}",
                "{\"classKeywords\":[\"\"]," + levels + "}",
                "{\"classKeywords\":[\"" + "k".repeat(41) + "\"]," + levels + "}",
                "{\"classKeywords\":[\"a\\u0000b\"]," + levels + "}",
                "{\"classKeywords\":[]," + levels + ",\"weeklyGoalMinutes\":-1}",
                "{\"classKeywords\":[]," + levels + ",\"weeklyGoalMinutes\":3001}",
                "{\"classKeywords\":[],\"targetLevel\":\"b2\"}",
                "{\"classKeywords\":[],\"level\":\"a2\"}",
                "{\"classKeywords\":[],\"level\":\"d1\",\"targetLevel\":\"b2\"}",
                "{\"classKeywords\":[],\"level\":\"A2\",\"targetLevel\":\"b2\"}",
                "{\"classKeywords\":[]," + levels + ",\"targetDate\":\"+999999999-01-01\"}",
                "{\"classKeywords\":[]," + levels + ",\"targetDate\":\"1999-01-01\"}",
                "{\"classKeywords\":[]," + levels + ",\"targetDate\":\"em breve\"}",
                "{\"classKeywords\":[]," + levels + ",\"userId\":\"" + UUID.randomUUID() + "\"}"}) {
            replace(me, SETTINGS, body).andExpect(status().isBadRequest());
        }
        assertThat(rows("english_settings", me)).isZero();
    }

    @Test
    void settingsAreIsolatedPerUser() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();

        replace(me, SETTINGS, VALID).andExpect(status().isOk());

        read(other, SETTINGS).andExpect(jsonPath("$.weeklyGoalMinutes").value(150));
        replace(other, SETTINGS, VALID.replace("200", "99")).andExpect(status().isOk());
        read(me, SETTINGS).andExpect(jsonPath("$.weeklyGoalMinutes").value(200));
        read(other, SETTINGS).andExpect(jsonPath("$.weeklyGoalMinutes").value(99));
    }
}
