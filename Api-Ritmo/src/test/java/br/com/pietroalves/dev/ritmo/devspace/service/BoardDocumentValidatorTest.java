package br.com.pietroalves.dev.ritmo.devspace.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardDocument;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardDocument.Edge;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardDocument.Node;
import br.com.pietroalves.dev.ritmo.devspace.model.NodeType;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

/** Os limites do desenho, exatamente na borda. */
class BoardDocumentValidatorTest {

    private static Node node(String id, double position, double size, String label) {
        return new Node(id, NodeType.BOX, position, -position, size, size, label, PaletteColor.JADE);
    }

    private static Edge edge(String id, String label) {
        return new Edge(id, "n0", "n0", label, false);
    }

    private static List<Node> nodes(int count) {
        return IntStream.range(0, count).mapToObj(i -> node("n" + i, 0, 100, null)).toList();
    }

    private static List<Edge> edges(int count) {
        return IntStream.range(0, count).mapToObj(i -> edge("e" + i, null)).toList();
    }

    private static void check(List<Node> nodes, List<Edge> edges) {
        BoardDocumentValidator.requireValid(new BoardDocument(nodes, edges));
    }

    private static void refuses(List<Node> nodes, List<Edge> edges) {
        assertThatThrownBy(() -> check(nodes, edges)).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void acceptsTheLimits() {
        assertThatCode(() -> check(nodes(500), edges(1000))).doesNotThrowAnyException();
        assertThatCode(() -> check(
                        List.of(
                                node("n0", 100_000, 4000, "a".repeat(500)),
                                node("i".repeat(64), -100_000, 10, "emoji 🚀")),
                        List.of(edge("e", "a".repeat(200)))))
                .doesNotThrowAnyException();
    }

    @Test
    void refusesOneBeyondTheLimits() {
        refuses(nodes(501), List.of());
        refuses(nodes(1), edges(1001));
        refuses(List.of(node("n0", 100_000.5, 100, null)), List.of());
        refuses(List.of(node("n0", Double.NaN, 100, null)), List.of());
        refuses(List.of(node("n0", 0, 9.9, null)), List.of());
        refuses(List.of(node("n0", 0, 4000.1, null)), List.of());
        refuses(List.of(node("i".repeat(65), 0, 100, null)), List.of());
        refuses(List.of(node("n0", 0, 100, "a".repeat(501))), List.of());
        refuses(List.of(node("n0", 0, 100, "\uD800")), List.of());
        refuses(nodes(1), List.of(edge("e", "a".repeat(201))));
    }
}
