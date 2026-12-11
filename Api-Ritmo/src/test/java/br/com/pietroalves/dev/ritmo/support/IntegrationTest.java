package br.com.pietroalves.dev.ritmo.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/** Base dos testes de ponta a ponta: aplicação inteira + banco real + MockMvc. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTest extends PostgresContainerSupport {

    public static final String PASSWORD = "uma-senha-forte-123";
    public static final String REFRESH_COOKIE = "ritmo_refresh";

    @Autowired
    protected MockMvc mvc;

    /** Uma sessão aberta: o que o front guardaria depois do login. */
    public record TestSession(String email, String accessToken, String refreshToken, String userId) {

        public String bearer() {
            return "Bearer " + accessToken;
        }
    }

    /** Cria um usuário novo (e-mail único) e devolve a sessão aberta. */
    protected TestSession registerUser() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@example.com";
        MvcResult result = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(email, PASSWORD, "Pessoa de Teste")))
                .andExpect(status().isCreated())
                .andReturn();
        return sessionFrom(email, result);
    }

    protected TestSession sessionFrom(String email, MvcResult result) throws Exception {
        String body = result.getResponse().getContentAsString();
        Cookie cookie = result.getResponse().getCookie(REFRESH_COOKIE);
        return new TestSession(
                email,
                JsonPath.read(body, "$.accessToken"),
                cookie == null ? null : cookie.getValue(),
                JsonPath.read(body, "$.user.id"));
    }

    protected static String json(String email, String password, String name) {
        return """
                {"email":"%s","password":"%s","name":"%s"}""".formatted(email, password, name);
    }
}
