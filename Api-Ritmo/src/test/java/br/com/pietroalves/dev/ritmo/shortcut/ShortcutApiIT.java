package br.com.pietroalves.dev.ritmo.shortcut;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.shortcut.service.ShortcutService;
import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.test.web.servlet.ResultActions;

class ShortcutApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/shortcuts";

    private ResultActions create(TestSession user, String title, String url) throws Exception {
        return mvc.perform(post(BASE)
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"" + title + "\",\"url\":\"" + url + "\"}"));
    }

    private ResultActions list(TestSession user) throws Exception {
        return mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    @Test
    void createsListsAndDeletesOnlyTheOwnersShortcuts() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String response = create(me, " E-mail ", "https://mail.example.com")
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(response, "$.id");

        list(me).andExpect(jsonPath("$[0].title").value("E-mail"));
        list(other).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(delete(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, other.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(delete(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isNoContent());
        list(me).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void editsTitleAddressAndColor() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = JsonPath.read(create(me, "Antigo", "https://a.example")
                .andExpect(jsonPath("$.color").value("jade"))
                .andReturn().getResponse().getContentAsString(), "$.id");

        edit(me, id, "Novo", "https://b.example", "pink").andExpect(status().isOk());
        list(me).andExpect(jsonPath("$[0].title").value("Novo"))
                .andExpect(jsonPath("$[0].url").value("https://b.example"))
                .andExpect(jsonPath("$[0].color").value("pink"));

        edit(other, id, "x", "https://x.example", "sky").andExpect(status().isNotFound());
        edit(me, id, "x", "https://x.example", "rainbow").andExpect(status().isBadRequest());
        edit(me, id, "x", "javascript:alert(1)", "sky").andExpect(status().isBadRequest());
    }

    @Test
    void keepsALogoThatOnlyItsOwnerCanSeeOrChange() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = JsonPath.read(create(me, "Com logo", "https://a.example")
                .andReturn().getResponse().getContentAsString(), "$.id");
        String logo = BASE + "/" + id + "/logo";
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 1, 2, 3};

        mvc.perform(upload(me, logo, png))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUpdatedAt").isNotEmpty());
        mvc.perform(get(logo).header(HttpHeaders.AUTHORIZATION, me.bearer()))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(png));

        mvc.perform(get(logo).header(HttpHeaders.AUTHORIZATION, other.bearer())).andExpect(status().isNotFound());
        mvc.perform(upload(other, logo, png)).andExpect(status().isNotFound());
        mvc.perform(delete(logo).header(HttpHeaders.AUTHORIZATION, other.bearer())).andExpect(status().isNotFound());
        mvc.perform(upload(me, logo, "<svg onload=alert(1)>".getBytes())).andExpect(status().isBadRequest());

        mvc.perform(delete(logo).header(HttpHeaders.AUTHORIZATION, me.bearer())).andExpect(status().isNoContent());
        list(me).andExpect(jsonPath("$[0].logoUpdatedAt").doesNotExist());
        mvc.perform(get(logo).header(HttpHeaders.AUTHORIZATION, me.bearer())).andExpect(status().isNotFound());
    }

    private RequestBuilder upload(TestSession user, String path, byte[] file) {
        return multipart(HttpMethod.PUT, path)
                .file(new MockMultipartFile("file", "logo.png", "image/png", file))
                .header(HttpHeaders.AUTHORIZATION, user.bearer());
    }

    private ResultActions edit(TestSession user, String id, String title, String url, String color) throws Exception {
        return mvc.perform(put(BASE + "/" + id)
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"" + title + "\",\"url\":\"" + url + "\",\"color\":\"" + color + "\"}"));
    }

    @Test
    void acceptsOnlyWebAddressesAndHasALimit() throws Exception {
        TestSession me = registerUser();
        create(me, "x", "javascript:alert(1)").andExpect(status().isBadRequest());
        create(me, "x", "https://user:senha@example.com").andExpect(status().isBadRequest());
        create(me, "", "https://example.com").andExpect(status().isBadRequest());

        for (int i = 0; i < ShortcutService.MAX_PER_USER; i++) {
            create(me, "n" + i, "https://example.com").andExpect(status().isCreated());
        }
        create(me, "demais", "https://example.com").andExpect(status().isConflict());
    }
}
