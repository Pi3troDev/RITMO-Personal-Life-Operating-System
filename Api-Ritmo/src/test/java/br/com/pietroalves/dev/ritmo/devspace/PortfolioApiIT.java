package br.com.pietroalves.dev.ritmo.devspace;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;

/** O que a página pública mostra e, principalmente, o que não mostra. */
class PortfolioApiIT extends DevSpaceApiTest {

    private static final String MINE = "/api/v1/dev/portfolio";

    private static String body(String slug, boolean enabled, String ids, String link) {
        return "{\"slug\":\"" + slug + "\",\"enabled\":" + enabled + ",\"displayName\":\"Lucas\",\"headline\":\"\","
                + "\"bio\":\"\",\"githubUrl\":\"" + link + "\",\"linkedinUrl\":\"\",\"showSkills\":true,"
                + "\"projectIds\":[" + ids + "]}";
    }

    @Test
    void publishesOnlyWhatWasChosenAndOnlyWhileEnabled() throws Exception {
        TestSession me = registerUser();
        String chosen = project(me);
        idOf(me, "/api/v1/projects", "{\"name\":\"Segredo\"}");
        idOf(me, SKILLS, "{\"area\":\"aws\",\"name\":\"SQS\",\"status\":\"known\"}");
        idOf(me, SKILLS, "{\"area\":\"aws\",\"name\":\"EKS\",\"status\":\"studying\"}");
        read(me, MINE).andExpect(status().isNoContent());

        replace(me, MINE, body("lucas-dev", false, "\"" + chosen + "\"", "")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/public/portfolios/lucas-dev")).andExpect(status().isNotFound());

        replace(me, MINE, body("lucas-dev", true, "\"" + chosen + "\"", "")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/public/portfolios/lucas-dev"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projects.length()").value(1))
                .andExpect(jsonPath("$.projects[0].name").value("RITMO"))
                .andExpect(jsonPath("$.skills.length()").value(1))
                .andExpect(content().string(Matchers.not(Matchers.containsString("@"))))
                .andExpect(content().string(Matchers.not(Matchers.containsString(chosen))));
    }

    @Test
    void refusesForeignProjectsTakenSlugsUnsafeLinksAndAnonymousWrites() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String theirs = project(other);

        replace(me, MINE, body("meu-lugar", true, "\"" + theirs + "\"", "")).andExpect(status().isNotFound());
        replace(me, MINE, body("meu-lugar", true, "", "javascript:alert(1)")).andExpect(status().isBadRequest());
        replace(me, MINE, body("meu-lugar", true, "", "")).andExpect(status().isOk());
        replace(other, MINE, body("meu-lugar", true, "", "")).andExpect(status().isConflict());
        mvc.perform(get(MINE)).andExpect(status().isUnauthorized());
    }
}
