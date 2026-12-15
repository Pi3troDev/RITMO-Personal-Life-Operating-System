package br.com.pietroalves.dev.ritmo.devspace;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Atalhos comuns aos testes de ponta a ponta do Dev Space. */
abstract class DevSpaceApiTest extends IntegrationTest {

    static final String SKILLS = "/api/v1/dev/skills";
    static final String BUGS = "/api/v1/dev/bugs";
    static final String IDEAS = "/api/v1/dev/ideas";
    static final String JOBS = "/api/v1/dev/jobs";
    static final String BOARDS = "/api/v1/dev/boards";

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    ResultActions create(TestSession user, String path, String json) throws Exception {
        return send(user, post(path), json);
    }

    ResultActions replace(TestSession user, String path, String json) throws Exception {
        return send(user, put(path), json);
    }

    ResultActions remove(TestSession user, String path) throws Exception {
        return mvc.perform(delete(path).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    ResultActions read(TestSession user, String path) throws Exception {
        return mvc.perform(get(path).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    /** Cria e devolve o id, exigindo que tenha dado certo. */
    String idOf(TestSession user, String path, String json) throws Exception {
        String body = create(user, path, json)
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    String project(TestSession user) throws Exception {
        return idOf(user, "/api/v1/projects", "{\"name\":\"RITMO\"}");
    }
}
