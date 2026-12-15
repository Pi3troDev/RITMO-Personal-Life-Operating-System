package br.com.pietroalves.dev.ritmo.devspace;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Os quadros contra o banco de verdade. */
class BoardApiIT extends DevSpaceApiTest {

    private static final String NODE =
            "{\"id\":\"a\",\"type\":\"frame-phone\",\"x\":-10.5,\"y\":0,\"width\":200,\"height\":400,"
                    + "\"label\":\"<b>Tela</b>\",\"color\":\"sky\"}";

    private static final String OTHER_NODE = NODE.replace("\"id\":\"a\"", "\"id\":\"b\"")
            .replace("frame-phone", "database");

    private static final String EDGE = "{\"id\":\"e1\",\"source\":\"a\",\"target\":\"b\",\"dashed\":true}";

    private static String document(String nodes, String edges) {
        return "{\"nodes\":[" + nodes + "],\"edges\":[" + edges + "]}";
    }

    private static String board(String name, String document) {
        return "{\"name\":\"" + name + "\",\"document\":" + document + "}";
    }

    private static String save(String name, String document, long version) {
        return "{\"name\":\"" + name + "\",\"version\":" + version + ",\"document\":" + document + "}";
    }

    @Test
    void savesTheDrawingAndListsWithoutIt() throws Exception {
        TestSession me = registerUser();
        String blank = create(me, BOARDS, "{\"name\":\" Vazio \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Vazio"))
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.nodeCount").value(0))
                .andExpect(jsonPath("$.document.nodes").isEmpty())
                .andExpect(jsonPath("$.document.edges").isEmpty())
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(blank, "$.id");

        replace(me, BOARDS + "/" + id, save("Fluxo", document(NODE + "," + OTHER_NODE, EDGE), 0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.nodeCount").value(2));
        read(me, BOARDS + "/" + id)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.document.nodes[0].type").value("frame-phone"))
                .andExpect(content().string(containsString("\"x\":-10.5,\"y\":0,\"width\":200,\"height\":400,")))
                .andExpect(jsonPath("$.document.nodes[0].x").value(-10.5))
                .andExpect(jsonPath("$.document.nodes[0].label").value("<b>Tela</b>"))
                .andExpect(jsonPath("$.document.edges[0].dashed").value(true))
                .andExpect(jsonPath("$.document.edges[0].label").doesNotExist());
        read(me, BOARDS)
                .andExpect(jsonPath("$[0].name").value("Fluxo"))
                .andExpect(jsonPath("$[0].version").value(1))
                .andExpect(jsonPath("$[0].nodeCount").value(2))
                .andExpect(jsonPath("$[0].document").doesNotExist());

        remove(me, BOARDS + "/" + id).andExpect(status().isNoContent());
        read(me, BOARDS + "/" + id).andExpect(status().isNotFound());
    }

    @Test
    void anOutdatedTabCannotOverwriteTheBoard() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, BOARDS, board("Meu", document(NODE, "")));

        replace(me, BOARDS + "/" + id, save("Aba um", document("", ""), 0)).andExpect(status().isOk());
        replace(me, BOARDS + "/" + id, save("Aba dois", document(NODE, ""), 0)).andExpect(status().isConflict());
        replace(me, BOARDS + "/" + id, save("Do futuro", document(NODE, ""), 7)).andExpect(status().isConflict());
        read(me, BOARDS + "/" + id)
                .andExpect(jsonPath("$.name").value("Aba um"))
                .andExpect(jsonPath("$.document.nodes").isEmpty());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "{\"nodes\":[]}",
        "{\"edges\":[]}",
        "{\"nodes\":[null],\"edges\":[]}",
        "{\"nodes\":[],\"edges\":[null]}",
        "{\"nodes\":[],\"edges\":[],\"viewport\":{}}",
        "{\"nodes\":[],\"edges\":[{\"id\":\"e\",\"source\":\"a\",\"target\":\"a\",\"dashed\":false}]}"
    })
    void refusesABrokenDocument(String document) throws Exception {
        create(registerUser(), BOARDS, board("x", document)).andExpect(status().isBadRequest());
    }

    /** Cada caso estraga um pedaço de uma forma válida. */
    @ParameterizedTest
    @ValueSource(strings = {
        "\"id\":\"a\"|\"id\":\"com espaço\"",
        "\"id\":\"a\"|\"id\":null",
        "frame-phone|hexagon",
        "\"type\":\"frame-phone\"|\"type\":0",
        "\"type\":\"frame-phone\"|\"type\":null",
        "\"sky\"|\"black\"",
        "\"color\":\"sky\"|\"color\":null",
        "-10.5|100001",
        "-10.5|1e999",
        "-10.5|\"NaN\"",
        "\"y\":0|\"y\":null",
        "\"width\":200|\"width\":9",
        "\"height\":400|\"height\":4001",
        "<b>Tela</b>|\\u0000",
        "\"color\":\"sky\"|\"color\":\"sky\",\"onClick\":\"alert(1)\""
    })
    void refusesABrokenNode(String change) throws Exception {
        String[] parts = change.split("\\|");
        String broken = NODE.replace(parts[0], parts[1]);

        create(registerUser(), BOARDS, board("x", document(broken, ""))).andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "\"target\":\"b\"|\"target\":\"z\"",
        "\"source\":\"a\"|\"source\":null",
        "\"id\":\"e1\"|\"id\":\"\"",
        "\"dashed\":true|\"dashed\":null",
        "\"dashed\":true|\"dashed\":true,\"animated\":true"
    })
    void refusesABrokenEdge(String change) throws Exception {
        String[] parts = change.split("\\|");
        String broken = EDGE.replace(parts[0], parts[1]);

        create(registerUser(), BOARDS, board("x", document(NODE + "," + OTHER_NODE, broken)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void refusesRepeatedIdsAndDrawingsThatAreTooBig() throws Exception {
        TestSession me = registerUser();
        create(me, BOARDS, board("x", document(NODE + "," + NODE, ""))).andExpect(status().isBadRequest());
        create(me, BOARDS, board("x", document(NODE + "," + OTHER_NODE, EDGE + "," + EDGE)))
                .andExpect(status().isBadRequest());

        // 500 formas cabem, mas não se cada uma levar um texto tão grande que o total passe de 500 KB.
        String heavy = IntStream.range(0, 500)
                .mapToObj(i -> NODE.replace("\"id\":\"a\"", "\"id\":\"n" + i + "\"")
                        .replace("<b>Tela</b>", "é".repeat(500)))
                .collect(Collectors.joining(","));
        create(me, BOARDS, board("x", document(heavy, "")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("O quadro passou de 500 KB. Divida o desenho em mais quadros."));

        String huge = " ".repeat(1_100_000);
        create(me, BOARDS, board("x", document(NODE, "") + huge)).andExpect(status().isContentTooLarge());
        read(me, BOARDS).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void refusesABadNameOrAMissingVersion() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, BOARDS, "{\"name\":\"Meu\"}");

        create(me, BOARDS, "{\"name\":\"\"}").andExpect(status().isBadRequest());
        create(me, BOARDS, "{\"name\":\"" + "x".repeat(121) + "\"}").andExpect(status().isBadRequest());
        replace(me, BOARDS + "/" + id, "{\"name\":\"x\",\"version\":0}").andExpect(status().isBadRequest());
        replace(me, BOARDS + "/" + id, "{\"name\":\"x\",\"document\":" + document("", "") + "}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void nobodyElseSeesOrTouchesMyBoard() throws Exception {
        TestSession me = registerUser();
        TestSession other = registerUser();
        String id = idOf(me, BOARDS, "{\"name\":\"Meu\"}");

        read(other, BOARDS).andExpect(jsonPath("$").isEmpty());
        read(other, BOARDS + "/" + id).andExpect(status().isNotFound());
        replace(other, BOARDS + "/" + id, save("Roubado", document("", ""), 0)).andExpect(status().isNotFound());
        remove(other, BOARDS + "/" + id).andExpect(status().isNotFound());
        mvc.perform(get(BOARDS)).andExpect(status().isUnauthorized());
        read(me, BOARDS + "/" + id).andExpect(jsonPath("$.name").value("Meu"));
    }
}
