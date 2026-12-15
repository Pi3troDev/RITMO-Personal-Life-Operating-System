package br.com.pietroalves.dev.ritmo.devspace;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** O quadro de vagas contra o banco de verdade. */
class JobApiIT extends DevSpaceApiTest {

    private static String job(String status, String extra) {
        return "{\"company\":\"Acme\",\"role\":\"Dev Java\",\"status\":\"" + status + "\"" + extra + "}";
    }

    @Test
    void aJobMovesThroughTheStages() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, JOBS, job("wishlist", ""));
        read(me, JOBS)
                .andExpect(jsonPath("$[0].notes").value(""))
                .andExpect(jsonPath("$[0].link").doesNotExist());

        String extra = ",\"link\":\"https://acme.example/vagas/1\",\"appliedOn\":\"2026-12-10\",\"notes\":\"RH\"";
        replace(me, JOBS + "/" + id, job("applied", extra))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("applied"))
                .andExpect(jsonPath("$.appliedOn").value("2026-12-10"))
                .andExpect(jsonPath("$.link").value("https://acme.example/vagas/1"));
        read(me, JOBS).andExpect(jsonPath("$[0].notes").value("RH"));

        remove(me, JOBS + "/" + id).andExpect(status().isNoContent());
        read(me, JOBS).andExpect(jsonPath("$").isEmpty());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        ",\"link\":\"javascript:alert(1)\"",
        ",\"link\":\"ftp://acme.example\"",
        ",\"link\":\"https://user:pass@acme.example\"",
        ",\"link\":\"https://acme.example/\\u0000\"",
        ",\"appliedOn\":\"1800-01-01\"",
        ",\"salary\":1"
    })
    void refusesBadInput(String extra) throws Exception {
        create(registerUser(), JOBS, job("applied", extra)).andExpect(status().isBadRequest());
    }

    @Test
    void refusesAnUnknownStageOrAMissingField() throws Exception {
        TestSession me = registerUser();

        create(me, JOBS, job("hired", "")).andExpect(status().isBadRequest());
        create(me, JOBS, "{\"company\":\"Acme\",\"role\":\"Dev\"}").andExpect(status().isBadRequest());
        create(me, JOBS, "{\"role\":\"Dev\",\"status\":\"offer\"}").andExpect(status().isBadRequest());
    }

    @Test
    void nobodyElseSeesOrTouchesMyJobs() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = idOf(me, JOBS, job("interview", ""));

        read(other, JOBS).andExpect(jsonPath("$").isEmpty());
        replace(other, JOBS + "/" + id, job("rejected", "")).andExpect(status().isNotFound());
        remove(other, JOBS + "/" + id).andExpect(status().isNotFound());
        mvc.perform(get(JOBS)).andExpect(status().isUnauthorized());
    }
}
