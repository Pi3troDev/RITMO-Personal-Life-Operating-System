package br.com.pietroalves.dev.ritmo.reading;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.dream.TestImages;
import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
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

/** A Leitura contra o banco de verdade. */
class BookApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/books";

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
        return mvc.perform(multipart(HttpMethod.PUT, BASE + "/" + id + "/cover")
                .file(new MockMultipartFile("file", "capa.png", "image/png", file))
                .header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private static String book(String title, int totalPages, String extra) {
        return "{\"title\":\"" + title + "\",\"totalPages\":" + totalPages + extra + "}";
    }

    private static String idOf(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String create(TestSession user, String title, String extra) throws Exception {
        return idOf(send(user, post(BASE), book(title, 200, extra)).andExpect(status().isCreated()));
    }

    private ResultActions readUpTo(TestSession user, String id, int page) throws Exception {
        return send(user, put(BASE + "/" + id + "/progress"), "{\"page\":" + page + "}");
    }

    private int rows(String table, String column, String id) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM " + table + " WHERE " + column + " = ?", Integer.class, UUID.fromString(id));
    }

    @Test
    void createsAndEditsABook() throws Exception {
        TestSession me = registerUser();

        send(me, post(BASE), book("  Arquitetura Limpa ", 432, ",\"author\":\"Robert C. Martin\",\"currentPage\":100"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Arquitetura Limpa"))
                .andExpect(jsonPath("$.status").value("reading"))
                .andExpect(jsonPath("$.currentPage").value(100))
                .andExpect(jsonPath("$.progress").value(23))
                .andExpect(jsonPath("$.startedOn").isNotEmpty())
                .andExpect(jsonPath("$.link").isEmpty())
                .andExpect(jsonPath("$.hasCover").value(false));
        // A página inicial não conta como lida hoje.
        call(me, get(BASE + "/summary")).andExpect(jsonPath("$.pagesToday").value(0));

        String id = create(me, "Refatoração", "");
        send(me, put(BASE + "/" + id), book(
                        "Refatoração", 456, ",\"status\":\"finished\",\"rating\":5,\"link\":\"https://exemplo.com/livro\""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("finished"))
                .andExpect(jsonPath("$.currentPage").value(456))
                .andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.link").value("https://exemplo.com/livro"));
        call(me, get(BASE))
                .andExpect(jsonPath("$[0].title").value("Refatoração"))
                .andExpect(jsonPath("$[1].title").value("Arquitetura Limpa"));
        call(me, get(BASE + "/summary")).andExpect(jsonPath("$.finishedThisYear").value(1));
    }

    @Test
    void progressBuildsOneLogPerDayAndCorrectsIt() throws Exception {
        TestSession me = registerUser();
        String id = create(me, "DDD", "");

        readUpTo(me, id, 30)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("reading"))
                .andExpect(jsonPath("$.pagesPerDay").value(30))
                .andExpect(jsonPath("$.estimatedFinish").isNotEmpty());
        readUpTo(me, id, 50);
        call(me, get(BASE + "/" + id + "/logs"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].startPage").value(0))
                .andExpect(jsonPath("$[0].pages").value(50));
        call(me, get(BASE + "/summary"))
                .andExpect(jsonPath("$.pagesToday").value(50))
                .andExpect(jsonPath("$.pagesLast7").value(50))
                .andExpect(jsonPath("$.streakDays").value(1))
                .andExpect(jsonPath("$.days.length()").value(14))
                .andExpect(jsonPath("$.days[13].pages").value(50));

        // Digitou a mais e corrigiu no mesmo dia.
        readUpTo(me, id, 40);
        call(me, get(BASE + "/summary")).andExpect(jsonPath("$.pagesToday").value(40));
        // Voltou para onde o dia começou: não leu nada.
        readUpTo(me, id, 0);
        call(me, get(BASE + "/" + id + "/logs")).andExpect(jsonPath("$.length()").value(0));

        readUpTo(me, id, 200)
                .andExpect(jsonPath("$.status").value("finished"))
                .andExpect(jsonPath("$.finishedOn").isNotEmpty())
                .andExpect(jsonPath("$.estimatedFinish").isEmpty());
        String logId = JsonPath.read(
                call(me, get(BASE + "/" + id + "/logs")).andReturn().getResponse().getContentAsString(), "$[0].id");
        call(me, delete(BASE + "/" + id + "/logs/" + logId)).andExpect(status().isNoContent());
        call(me, get(BASE + "/summary")).andExpect(jsonPath("$.pagesToday").value(0));
    }

    @Test
    void refusesInvalidData() throws Exception {
        TestSession me = registerUser();
        String id = create(me, "Livro", "");

        send(me, post(BASE), "{\"title\":\"Sem páginas\"}").andExpect(status().isBadRequest());
        send(me, post(BASE), book(" ", 10, "")).andExpect(status().isBadRequest());
        send(me, post(BASE), book("Livro", 0, "")).andExpect(status().isBadRequest());
        send(me, post(BASE), book("Livro", 10, ",\"currentPage\":11")).andExpect(status().isBadRequest());
        // Um link que executaria código ao ser clicado.
        send(me, post(BASE), book("Livro", 10, ",\"link\":\"javascript:alert(1)\""))
                .andExpect(status().isBadRequest());
        send(me, post(BASE), book("Livro", 10, ",\"status\":\"finished\",\"finishedOn\":\"2999-01-01\""))
                .andExpect(status().isBadRequest());
        readUpTo(me, id, 201).andExpect(status().isBadRequest());
        readUpTo(me, id, -1).andExpect(status().isBadRequest());
    }

    @Test
    void keepsTheCoverAsAJpegAndDeletesEverythingWithTheBook() throws Exception {
        TestSession me = registerUser();
        String id = create(me, "Com capa", "");

        upload(me, id, "isto não é uma imagem".getBytes()).andExpect(status().isBadRequest());
        upload(me, id, TestImages.png(TestImages.quadrants(1200, 1800)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasCover").value(true))
                .andExpect(jsonPath("$.coverVersion").isNotEmpty());
        byte[] cover = call(me, get(BASE + "/" + id + "/cover"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andReturn()
                .getResponse()
                .getContentAsByteArray();
        assertThat(cover).startsWith((byte) 0xFF, (byte) 0xD8);

        send(me, post(BASE + "/" + id + "/quotes"), "{\"text\":\"Uma frase\",\"page\":12}")
                .andExpect(status().isCreated());
        readUpTo(me, id, 10);
        call(me, delete(BASE + "/" + id)).andExpect(status().isNoContent());

        assertThat(rows("book_covers", "book_id", id)).isZero();
        assertThat(rows("book_quotes", "book_id", id)).isZero();
        assertThat(rows("reading_logs", "book_id", id)).isZero();
    }

    @Test
    void anotherUserSeesAndChangesNothing() throws Exception {
        TestSession owner = registerUser();
        TestSession stranger = registerUser();
        String id = create(owner, "Particular", "");
        upload(owner, id, TestImages.png(TestImages.quadrants(16, 16)));
        readUpTo(owner, id, 10);
        String quoteId = idOf(send(owner, post(BASE + "/" + id + "/quotes"), "{\"text\":\"Segredo\"}"));
        String logId = JsonPath.read(
                call(owner, get(BASE + "/" + id + "/logs")).andReturn().getResponse().getContentAsString(), "$[0].id");

        call(stranger, get(BASE)).andExpect(jsonPath("$.length()").value(0));
        call(stranger, get(BASE + "/summary")).andExpect(jsonPath("$.pagesToday").value(0));
        send(stranger, put(BASE + "/" + id), book("Meu agora", 10, "")).andExpect(status().isNotFound());
        readUpTo(stranger, id, 20).andExpect(status().isNotFound());
        call(stranger, get(BASE + "/" + id + "/cover")).andExpect(status().isNotFound());
        upload(stranger, id, TestImages.png(TestImages.quadrants(16, 16))).andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/" + id + "/cover")).andExpect(status().isNotFound());
        call(stranger, get(BASE + "/" + id + "/logs")).andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/" + id + "/logs/" + logId)).andExpect(status().isNotFound());
        call(stranger, get(BASE + "/" + id + "/quotes")).andExpect(status().isNotFound());
        send(stranger, post(BASE + "/" + id + "/quotes"), "{\"text\":\"x\"}").andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/" + id + "/quotes/" + quoteId)).andExpect(status().isNotFound());
        call(stranger, delete(BASE + "/" + id)).andExpect(status().isNotFound());

        // A citação de um livro não se apaga por outro livro, mesmo sendo o dono dele.
        String mine = create(stranger, "Outro", "");
        call(stranger, delete(BASE + "/" + mine + "/quotes/" + quoteId)).andExpect(status().isNotFound());

        call(owner, get(BASE)).andExpect(jsonPath("$[0].title").value("Particular"))
                .andExpect(jsonPath("$[0].currentPage").value(10));
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
    }
}
