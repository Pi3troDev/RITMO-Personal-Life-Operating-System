package br.com.pietroalves.dev.ritmo.project;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.common.LogoImageTest;
import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

/** Projetos de ponta a ponta: CRUD, vínculo com tarefas, logo e isolamento entre usuários. */
class ProjectApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/projects";

    private ResultActions postJson(TestSession user, String url, String body) throws Exception {
        return mvc.perform(post(url)
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ResultActions read(TestSession user, String url) throws Exception {
        return mvc.perform(get(url).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private static String id(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String createProject(TestSession user, String name) throws Exception {
        return id(postJson(user, BASE, "{\"name\":\"" + name + "\"}").andExpect(status().isCreated()));
    }

    private String createTask(TestSession user, String title, String projectId) throws Exception {
        String body = "{\"title\":\"" + title + "\",\"projectId\":\"" + projectId + "\"}";
        return id(postJson(user, "/api/v1/tasks", body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.projectId").value(projectId)));
    }

    private ResultActions upload(TestSession user, String projectId, byte[] bytes) throws Exception {
        return mvc.perform(multipart(HttpMethod.PUT, BASE + "/" + projectId + "/logo")
                .file(new MockMultipartFile("file", "logo.png", "image/png", bytes))
                .header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    @Test
    void createsAProjectWithItsLinks() throws Exception {
        TestSession me = registerUser();

        postJson(me, BASE, "{\"name\":\"RITMO\",\"description\":\"Meu sistema\",\"siteUrl\":\"https://ritmo.dev\","
                        + "\"repositoryUrl\":\"https://github.com/a/ritmo\",\"dueDate\":\"2030-01-31\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("active"))
                .andExpect(jsonPath("$.siteUrl").value("https://ritmo.dev"))
                .andExpect(jsonPath("$.repositoryUrl").value("https://github.com/a/ritmo"))
                .andExpect(jsonPath("$.dueDate").value("2030-01-31"))
                .andExpect(jsonPath("$.progress").value(0))
                .andExpect(jsonPath("$.logoUpdatedAt").isEmpty());
        read(me, BASE).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void refusesDangerousOrMalformedLinks() throws Exception {
        TestSession me = registerUser();

        for (String url : new String[] {
            "javascript:alert(1)", "data:text/html,x", "ftp://x.com", "github.com/a", "https://user:pass@x.com"
        }) {
            postJson(me, BASE, "{\"name\":\"x\",\"siteUrl\":\"" + url + "\"}").andExpect(status().isBadRequest());
        }
    }

    @Test
    void tasksDriveTheProgressAndCanBeFilteredByProject() throws Exception {
        TestSession me = registerUser();
        String project = createProject(me, "RITMO");
        createTask(me, "Uma", project);
        createTask(me, "Duas", project);
        postJson(me, "/api/v1/tasks", "{\"title\":\"Solta\"}").andExpect(status().isCreated());

        read(me, BASE + "/" + project)
                .andExpect(jsonPath("$.openTaskCount").value(2))
                .andExpect(jsonPath("$.doneTaskCount").value(0));
        read(me, "/api/v1/tasks?projectId=" + project).andExpect(jsonPath("$.items.length()").value(2));
    }

    @Test
    void editsAndDeletesKeepingTheTasks() throws Exception {
        TestSession me = registerUser();
        String project = createProject(me, "Velho");
        String task = createTask(me, "Fica", project);

        mvc.perform(put(BASE + "/" + project)
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Novo\",\"status\":\"paused\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Novo"))
                .andExpect(jsonPath("$.status").value("paused"))
                .andExpect(jsonPath("$.openTaskCount").value(1));

        upload(me, project, LogoImageTest.PNG).andExpect(status().isOk());
        mvc.perform(delete(BASE + "/" + project).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());

        read(me, BASE + "/" + project).andExpect(status().isNotFound());
        read(me, "/api/v1/tasks/" + task)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projectId").isEmpty());
    }

    @Test
    void uploadsDownloadsAndRemovesTheLogo() throws Exception {
        TestSession me = registerUser();
        String project = createProject(me, "Com logo");
        String logo = BASE + "/" + project + "/logo";

        read(me, logo).andExpect(status().isNotFound());
        upload(me, project, LogoImageTest.PNG)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUpdatedAt").isNotEmpty());
        read(me, logo)
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(LogoImageTest.PNG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
        // O nome e o tipo declarados dizem "png", mas o conteúdo é um SVG com script: recusado.
        upload(me, project, "<svg><script/></svg>".getBytes()).andExpect(status().isBadRequest());

        mvc.perform(delete(logo).header(HttpHeaders.AUTHORIZATION, me.bearer())).andExpect(status().isNoContent());
        read(me, logo).andExpect(status().isNotFound());
    }

    @Test
    void anotherUserCannotSeeTouchOrLinkToMyProject() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String project = createProject(me, "Secreto");
        upload(me, project, LogoImageTest.PNG).andExpect(status().isOk());

        read(other, BASE).andExpect(jsonPath("$.length()").value(0));
        read(other, BASE + "/" + project).andExpect(status().isNotFound());
        read(other, BASE + "/" + project + "/logo").andExpect(status().isNotFound());
        upload(other, project, LogoImageTest.PNG).andExpect(status().isNotFound());
        mvc.perform(delete(BASE + "/" + project).header(HttpHeaders.AUTHORIZATION, other.bearer()))
                .andExpect(status().isNotFound());
        postJson(other, "/api/v1/tasks", "{\"title\":\"x\",\"projectId\":\"" + project + "\"}")
                .andExpect(status().isNotFound());
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
        mvc.perform(post(BASE).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"x\"}"))
                .andExpect(status().isUnauthorized());
    }
}
