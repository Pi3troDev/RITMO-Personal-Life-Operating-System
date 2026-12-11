package br.com.pietroalves.dev.ritmo.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

class TaskApiIT extends IntegrationTest {

    private String createTask(TestSession me, String body) throws Exception {
        return mvc.perform(post("/api/v1/tasks")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
    }

    private String columnId(TestSession me, String category) throws Exception {
        String board = mvc.perform(get("/api/v1/boards/default").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andReturn()
                .getResponse()
                .getContentAsString();
        List<String> ids = JsonPath.read(board, "$.columns[?(@.statusCategory=='" + category + "')].id");
        return ids.get(0);
    }

    @Test
    void createdTaskLandsInTodoByDefault() throws Exception {
        TestSession me = registerUser();

        String task = createTask(me, "{\"title\":\"  Estudar Spring  \",\"tags\":[\"java\",\" java \",\"back\"]}");

        assertThat((String) JsonPath.read(task, "$.title")).isEqualTo("Estudar Spring");
        assertThat((String) JsonPath.read(task, "$.status")).isEqualTo("todo");
        assertThat((String) JsonPath.read(task, "$.priority")).isEqualTo("none");
        assertThat((String) JsonPath.read(task, "$.createdAt")).isNotBlank();
        assertThat((String) JsonPath.read(task, "$.updatedAt")).isNotBlank();
        assertThat((List<String>) JsonPath.read(task, "$.tags")).containsExactly("java", "back");
    }

    @Test
    void appendsNewTasksToTheEndOfTheColumn() throws Exception {
        TestSession me = registerUser();

        double first = JsonPath.<Number>read(createTask(me, "{\"title\":\"A\"}"), "$.position").doubleValue();
        double second = JsonPath.<Number>read(createTask(me, "{\"title\":\"B\"}"), "$.position").doubleValue();

        assertThat(second).isGreaterThan(first);
    }

    @Test
    void movingToDoneRecordsCompletionAndReopeningClearsIt() throws Exception {
        TestSession me = registerUser();
        String id = JsonPath.read(createTask(me, "{\"title\":\"Entregar\"}"), "$.id");

        mvc.perform(patch("/api/v1/tasks/" + id + "/move")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"columnId\":\"%s\"}".formatted(columnId(me, "done"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("done"))
                .andExpect(jsonPath("$.completedAt").isNotEmpty());

        mvc.perform(patch("/api/v1/tasks/" + id + "/move")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"columnId\":\"%s\",\"position\":500.5}".formatted(columnId(me, "in_progress"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("in_progress"))
                .andExpect(jsonPath("$.position").value(500.5))
                .andExpect(jsonPath("$.completedAt").doesNotExist());
    }

    @Test
    void updatesAndDeletes() throws Exception {
        TestSession me = registerUser();
        String id = JsonPath.read(createTask(me, "{\"title\":\"Antes\"}"), "$.id");

        mvc.perform(put("/api/v1/tasks/" + id)
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Depois\",\"priority\":\"high\",\"dueDate\":\"2026-12-31\","
                                + "\"estimateMinutes\":45}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Depois"))
                .andExpect(jsonPath("$.priority").value("high"))
                .andExpect(jsonPath("$.dueDate").value("2026-12-31"))
                .andExpect(jsonPath("$.estimateMinutes").value(45));

        mvc.perform(delete("/api/v1/tasks/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/tasks/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNotFound());
    }

    @Test
    void listsWithFiltersAndPagination() throws Exception {
        TestSession me = registerUser();
        String area = JsonPath.<List<String>>read(
                        mvc.perform(get("/api/v1/areas").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                                .andReturn()
                                .getResponse()
                                .getContentAsString(),
                        "$[*].id")
                .get(0);
        createTask(me, "{\"title\":\"Na área\",\"areaId\":\"%s\"}".formatted(area));
        createTask(me, "{\"title\":\"Sem área 1\"}");
        createTask(me, "{\"title\":\"Sem área 2\"}");

        mvc.perform(get("/api/v1/tasks").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(3));
        mvc.perform(get("/api/v1/tasks?areaId=" + area).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(jsonPath("$.totalItems").value(1));
        mvc.perform(get("/api/v1/tasks?status=done").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(jsonPath("$.totalItems").value(0));
        mvc.perform(get("/api/v1/tasks?size=2&page=1").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    void rejectsAbusivePagingAndUnknownFilters() throws Exception {
        TestSession me = registerUser();

        mvc.perform(get("/api/v1/tasks?size=100000").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/tasks?page=-1").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/tasks?status=inventado").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/tasks/nao-e-uuid").header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsInvalidTaskData() throws Exception {
        TestSession me = registerUser();

        mvc.perform(post("/api/v1/tasks")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"\",\"estimateMinutes\":-5}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists())
                .andExpect(jsonPath("$.errors.estimateMinutes").exists());
    }

    @Test
    void cannotUseAnotherUsersAreaOrColumn() throws Exception {
        TestSession owner = registerUser();
        TestSession intruder = registerUser();
        String ownerArea = JsonPath.<List<String>>read(
                        mvc.perform(get("/api/v1/areas").header(HttpHeaders.AUTHORIZATION, owner.bearer()))
                                .andReturn()
                                .getResponse()
                                .getContentAsString(),
                        "$[*].id")
                .get(0);
        String ownerColumn = columnId(owner, "todo");

        mvc.perform(post("/api/v1/tasks")
                        .header(HttpHeaders.AUTHORIZATION, intruder.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"x\",\"areaId\":\"%s\"}".formatted(ownerArea)))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/tasks")
                        .header(HttpHeaders.AUTHORIZATION, intruder.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"x\",\"columnId\":\"%s\"}".formatted(ownerColumn)))
                .andExpect(status().isNotFound());
    }

    @Test
    void otherUsersCannotReadMoveEditOrDeleteMyTask() throws Exception {
        TestSession owner = registerUser();
        TestSession intruder = registerUser();
        String id = JsonPath.read(createTask(owner, "{\"title\":\"Privada\"}"), "$.id");

        mvc.perform(get("/api/v1/tasks/" + id).header(HttpHeaders.AUTHORIZATION, intruder.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/v1/tasks/" + id)
                        .header(HttpHeaders.AUTHORIZATION, intruder.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Invadida\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(patch("/api/v1/tasks/" + id + "/move")
                        .header(HttpHeaders.AUTHORIZATION, intruder.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"columnId\":\"%s\"}".formatted(columnId(intruder, "done"))))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/tasks/" + id).header(HttpHeaders.AUTHORIZATION, intruder.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/tasks").header(HttpHeaders.AUTHORIZATION, intruder.bearer()))
                .andExpect(jsonPath("$.totalItems").value(0));

        mvc.perform(get("/api/v1/tasks/" + id).header(HttpHeaders.AUTHORIZATION, owner.bearer()))
                .andExpect(jsonPath("$.title").value("Privada"));
    }

    @Test
    void unknownTaskIdIsNotFound() throws Exception {
        TestSession me = registerUser();

        mvc.perform(get("/api/v1/tasks/" + UUID.randomUUID()).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNotFound());
    }
}
