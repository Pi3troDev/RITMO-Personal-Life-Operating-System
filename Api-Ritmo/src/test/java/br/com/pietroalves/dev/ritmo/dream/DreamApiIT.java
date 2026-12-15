package br.com.pietroalves.dev.ritmo.dream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.awt.image.BufferedImage;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** O Mural dos Sonhos contra o banco de verdade. */
class DreamApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/dreams";

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions call(TestSession user, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private ResultActions upload(TestSession user, String id, byte[] file) throws Exception {
        return mvc.perform(multipart(HttpMethod.PUT, BASE + "/" + id + "/image")
                // O nome e o tipo declarados são ignorados: o que vale é o conteúdo.
                .file(new MockMultipartFile("file", "foto.gif", "image/gif", file))
                .header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private static String dream(String title, String extra) {
        return "{\"title\":\"" + title + "\"" + extra + "}";
    }

    private static String idOf(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String create(TestSession user, String title, String extra) throws Exception {
        return idOf(send(user, post(BASE), dream(title, extra)).andExpect(status().isCreated()));
    }

    private int rows(String table, String column, String id) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM " + table + " WHERE " + column + " = ?", Integer.class, UUID.fromString(id));
    }

    @Test
    void createsEditsAchievesAndDeletes() throws Exception {
        TestSession me = registerUser();

        send(me, post(BASE), dream("  Conhecer o Japão ", ""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Conhecer o Japão"))
                .andExpect(jsonPath("$.why").value(""))
                .andExpect(jsonPath("$.manualProgress").value(0))
                .andExpect(jsonPath("$.progress").value(0))
                .andExpect(jsonPath("$.hasImage").value(false))
                .andExpect(jsonPath("$.imageVersion").isEmpty())
                .andExpect(jsonPath("$.targetDate").isEmpty())
                .andExpect(jsonPath("$.goalId").isEmpty())
                .andExpect(jsonPath("$.achievedAt").isEmpty())
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
        String id = create(me, "Casa na praia", ",\"why\":\"Paz\",\"targetDate\":\"2027-12-31\",\"manualProgress\":40");

        // Na ordem de criação.
        call(me, get(BASE))
                .andExpect(jsonPath("$[0].title").value("Conhecer o Japão"))
                .andExpect(jsonPath("$[1].why").value("Paz"))
                .andExpect(jsonPath("$[1].targetDate").value("2027-12-31"))
                .andExpect(jsonPath("$[1].progress").value(40));

        send(me, put(BASE + "/" + id), dream("Casa", ",\"achieved\":true,\"manualProgress\":40"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progress").value(100))
                .andExpect(jsonPath("$.achievedAt").isNotEmpty())
                // O PUT substitui tudo: o que não veio volta ao padrão.
                .andExpect(jsonPath("$.why").value(""))
                .andExpect(jsonPath("$.targetDate").isEmpty());
        send(me, put(BASE + "/" + id), dream("Casa", ",\"manualProgress\":40"))
                .andExpect(jsonPath("$.achievedAt").isEmpty())
                .andExpect(jsonPath("$.progress").value(40));

        call(me, delete(BASE + "/" + id)).andExpect(status().isNoContent());
        call(me, get(BASE)).andExpect(jsonPath("$.length()").value(1));
        call(me, delete(BASE + "/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void refusesBadInput() throws Exception {
        TestSession me = registerUser();

        send(me, post(BASE), dream(" ", "")).andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
        send(me, post(BASE), dream("x".repeat(121), "")).andExpect(status().isBadRequest());
        send(me, post(BASE), dream("x", ",\"why\":\"" + "y".repeat(2001) + "\"")).andExpect(status().isBadRequest());
        send(me, post(BASE), dream("x", ",\"manualProgress\":101")).andExpect(status().isBadRequest());
        send(me, post(BASE), dream("x", ",\"manualProgress\":-1")).andExpect(status().isBadRequest());
        send(me, post(BASE), dream("x", ",\"targetDate\":\"+999999999-01-01\"")).andExpect(status().isBadRequest());
        send(me, post(BASE), dream("x", ",\"targetDate\":\"1800-01-01\"")).andExpect(status().isBadRequest());
        send(me, post(BASE), dream("x", ",\"goalId\":\"" + UUID.randomUUID() + "\""))
                .andExpect(status().isNotFound());
        // Campos que só o servidor preenche (ou que não existem) são rejeitados.
        send(me, post(BASE), dream("x", ",\"progress\":50")).andExpect(status().isBadRequest());
        send(me, post(BASE), dream("x", ",\"userId\":\"" + me.userId() + "\"")).andExpect(status().isBadRequest());
        call(me, get(BASE + "/today?date=ontem")).andExpect(status().isBadRequest());
        call(me, get(BASE)).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void requiresAToken() throws Exception {
        String one = BASE + "/" + UUID.randomUUID();
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
        mvc.perform(get(BASE + "/today")).andExpect(status().isUnauthorized());
        mvc.perform(get(one + "/image")).andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
    }

    @Test
    void thereIsALimitOfThirtyDreams() throws Exception {
        TestSession me = registerUser();
        for (int i = 0; i < 30; i++) {
            create(me, "Sonho " + i, "");
        }

        send(me, post(BASE), dream("demais", "")).andExpect(status().isConflict());
        create(registerUser(), "o limite é de cada um", "");
    }

    @Test
    void theLinkedGoalDrivesTheProgressWithTheSameNumberAsTheGoalsScreen() throws Exception {
        TestSession me = registerUser();
        String goalBase = "{\"name\":\"Meta\",\"category\":\"personal\",\"icon\":\"plane\",";
        String steps = goalBase + "\"progressMode\":\"milestones\","
                + "\"milestones\":[{\"title\":\"a\"},{\"title\":\"b\"},{\"title\":\"c\"}]}";
        String body = send(me, post("/api/v1/goals"), steps).andReturn().getResponse().getContentAsString();
        String goal = JsonPath.read(body, "$.id");
        String first = JsonPath.read(body, "$.milestones[0].id");
        String metric = idOf(send(me, post("/api/v1/goals"),
                goalBase + "\"progressMode\":\"metric\",\"metric\":{\"kind\":\"money\",\"target\":800}}"));
        send(me, put("/api/v1/goals/" + metric + "/progress"), "{\"value\":200}");

        String byMetric = create(me, "Reserva", ",\"goalId\":\"" + metric + "\"");
        String id = idOf(send(me, post(BASE), dream("Viagem", ",\"manualProgress\":90,\"goalId\":\"" + goal + "\""))
                .andExpect(jsonPath("$.progress").value(0))
                .andExpect(jsonPath("$.manualProgress").value(90))
                .andExpect(jsonPath("$.goalId").value(goal)));
        send(me, patch("/api/v1/goals/" + goal + "/milestones/" + first), "{\"done\":true}")
                .andExpect(jsonPath("$.progress").value(33));

        call(me, get(BASE))
                .andExpect(jsonPath("$[0].id").value(byMetric))
                .andExpect(jsonPath("$[0].progress").value(25))
                .andExpect(jsonPath("$[1].progress").value(33));

        // Apagar o objetivo só solta o vínculo.
        call(me, delete("/api/v1/goals/" + goal)).andExpect(status().isNoContent());
        call(me, get(BASE))
                .andExpect(jsonPath("$[1].id").value(id))
                .andExpect(jsonPath("$[1].goalId").isEmpty())
                .andExpect(jsonPath("$[1].progress").value(90));
    }

    @Test
    void keepsAPhotoWithoutMetadataAndOnlyForItsOwner() throws Exception {
        TestSession me = registerUser();
        String id = create(me, "Com foto", "");
        String image = BASE + "/" + id + "/image";
        byte[] photo = TestImages.withExif(
                TestImages.jpeg(TestImages.quadrants(2400, 1200)), 6, ByteOrder.LITTLE_ENDIAN);

        call(me, get(image)).andExpect(status().isNotFound());
        String first = JsonPath.read(upload(me, id, photo)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasImage").value(true))
                .andReturn().getResponse().getContentAsString(), "$.imageVersion");

        byte[] stored = call(me, get(image))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"))
                .andExpect(header().string("Cache-Control", containsString("private")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(stored, StandardCharsets.ISO_8859_1)).doesNotContain("Exif", TestImages.SECRET);
        BufferedImage result = TestImages.read(stored);
        assertThat(result.getWidth()).isEqualTo(800);
        assertThat(result.getHeight()).isEqualTo(1600);

        // Trocar a foto muda a versão.
        upload(me, id, TestImages.png(TestImages.quadrants(40, 20)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageVersion").value(org.hamcrest.Matchers.not(first)));
        assertThat(TestImages.read(call(me, get(image)).andReturn().getResponse().getContentAsByteArray())
                        .getWidth())
                .isEqualTo(40);
        // Editar o sonho não mexe na foto.
        send(me, put(BASE + "/" + id), dream("Outro nome", "")).andExpect(jsonPath("$.hasImage").value(true));

        call(me, delete(image)).andExpect(status().isNoContent());
        call(me, get(image)).andExpect(status().isNotFound());
        call(me, get(BASE))
                .andExpect(jsonPath("$[0].hasImage").value(false))
                .andExpect(jsonPath("$[0].imageVersion").isEmpty());
        call(me, delete(image)).andExpect(status().isNoContent());
    }

    @Test
    void refusesFilesThatAreNotAcceptableImages() throws Exception {
        TestSession me = registerUser();
        String id = create(me, "Sem foto", "");

        upload(me, id, "<svg onload=alert(1)>".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
        upload(me, id, new byte[0]).andExpect(status().isBadRequest());
        upload(me, id, TestImages.pngHeaderOnly(10_000, 10_000)).andExpect(status().isBadRequest());
        upload(me, id, new byte[8 * 1024 * 1024 + 1]).andExpect(status().isBadRequest());
        mvc.perform(multipart(HttpMethod.PUT, BASE + "/" + id + "/image")
                        .header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isBadRequest());
        assertThat(rows("dream_images", "dream_id", id)).isZero();
    }

    @Test
    void nobodyElseCanSeeOrTouchMyDreams() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = create(me, "Só meu", "");
        String image = BASE + "/" + id + "/image";
        byte[] photo = TestImages.png(TestImages.quadrants(20, 20));
        upload(me, id, photo).andExpect(status().isOk());
        String myGoal = idOf(send(me, post("/api/v1/goals"),
                "{\"name\":\"Meta\",\"category\":\"personal\",\"icon\":\"plane\",\"progressMode\":\"manual\"}"));

        call(other, get(BASE)).andExpect(jsonPath("$").isEmpty());
        call(other, get(BASE + "/today")).andExpect(status().isNoContent());
        send(other, put(BASE + "/" + id), dream("Roubado", "")).andExpect(status().isNotFound());
        call(other, get(image)).andExpect(status().isNotFound());
        upload(other, id, photo).andExpect(status().isNotFound());
        call(other, delete(image)).andExpect(status().isNotFound());
        call(other, delete(BASE + "/" + id)).andExpect(status().isNotFound());
        send(other, post(BASE), dream("Dele", ",\"goalId\":\"" + myGoal + "\"")).andExpect(status().isNotFound());
        String his = create(other, "Dele", "");
        send(other, put(BASE + "/" + his), dream("Dele", ",\"goalId\":\"" + myGoal + "\""))
                .andExpect(status().isNotFound());

        call(me, get(BASE))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Só meu"))
                .andExpect(jsonPath("$[0].hasImage").value(true));
    }

    @Test
    void theDreamOfTheDayIsPendingStableAndTakesTurns() throws Exception {
        TestSession me = registerUser();
        call(me, get(BASE + "/today")).andExpect(status().isNoContent());
        create(me, "Realizado", ",\"achieved\":true");
        call(me, get(BASE + "/today?date=2027-01-01")).andExpect(status().isNoContent());
        String one = create(me, "Um", "");
        String two = create(me, "Dois", "");

        String monday = todayId(me, "2027-01-04");
        String tuesday = todayId(me, "2027-01-05");

        assertThat(new String[] {monday, tuesday}).containsExactlyInAnyOrder(one, two);
        assertThat(todayId(me, "2027-01-04")).isEqualTo(monday);
        assertThat(todayId(me, "2027-01-06")).isEqualTo(monday);
        call(me, get(BASE + "/today")).andExpect(status().isOk()).andExpect(jsonPath("$.achievedAt").isEmpty());
    }

    private String todayId(TestSession user, String date) throws Exception {
        return idOf(call(user, get(BASE + "/today?date=" + date)).andExpect(status().isOk()));
    }

    @Test
    void deletingTheDreamOrTheAccountErasesThePhotos() throws Exception {
        TestSession me = registerUser();
        byte[] photo = TestImages.png(TestImages.quadrants(20, 20));
        String deleted = create(me, "Vai sair", "");
        String kept = create(me, "Fica até a conta sair", "");
        upload(me, deleted, photo).andExpect(status().isOk());
        upload(me, kept, photo).andExpect(status().isOk());

        call(me, delete(BASE + "/" + deleted)).andExpect(status().isNoContent());
        assertThat(rows("dream_images", "dream_id", deleted)).isZero();
        assertThat(rows("dream_images", "dream_id", kept)).isOne();

        send(me, delete("/api/v1/users/me"), "{\"password\":\"" + PASSWORD + "\"}").andExpect(status().isNoContent());
        assertThat(rows("dreams", "user_id", me.userId())).isZero();
        assertThat(rows("dream_images", "dream_id", kept)).isZero();
    }
}
