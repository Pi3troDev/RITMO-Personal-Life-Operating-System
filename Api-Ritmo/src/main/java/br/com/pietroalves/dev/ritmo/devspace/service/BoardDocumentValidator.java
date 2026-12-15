package br.com.pietroalves.dev.ritmo.devspace.service;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.devspace.dto.BoardDocument;
import br.com.pietroalves.dev.ritmo.devspace.dto.StorableText;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/** As regras do desenho de um quadro. Qualquer coisa fora delas recusa o pedido inteiro. */
final class BoardDocumentValidator {

    static final int MAX_NODES = 500;
    static final int MAX_EDGES = 1000;
    static final int MAX_NODE_LABEL = 500;
    static final int MAX_EDGE_LABEL = 200;
    static final double MAX_COORDINATE = 100_000;
    static final double MIN_SIZE = 10;
    static final double MAX_SIZE = 4000;

    private static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{1,64}");

    private BoardDocumentValidator() {}

    static void requireValid(BoardDocument document) {
        List<BoardDocument.Node> nodes = document.nodes();
        List<BoardDocument.Edge> edges = document.edges();
        if (nodes == null || edges == null) {
            throw new InvalidRequestException("O desenho precisa das listas de formas e de ligações.");
        }
        require(nodes.size() <= MAX_NODES, "Limite de " + MAX_NODES + " formas por quadro.");
        require(edges.size() <= MAX_EDGES, "Limite de " + MAX_EDGES + " ligações por quadro.");
        Set<String> nodeIds = new HashSet<>();
        for (BoardDocument.Node node : nodes) {
            requireNode(node);
            require(nodeIds.add(node.id()), "Há formas com o mesmo id.");
        }
        Set<String> edgeIds = new HashSet<>();
        for (BoardDocument.Edge edge : edges) {
            requireEdge(edge, nodeIds);
            require(edgeIds.add(edge.id()), "Há ligações com o mesmo id.");
        }
    }

    private static void requireNode(BoardDocument.Node node) {
        require(node != null, "Há uma forma vazia no desenho.");
        requireId(node.id());
        require(node.type() != null, "Toda forma precisa de um tipo.");
        require(node.color() != null, "Toda forma precisa de uma cor.");
        requireWithin(node.x(), -MAX_COORDINATE, MAX_COORDINATE, "Posição fora do quadro.");
        requireWithin(node.y(), -MAX_COORDINATE, MAX_COORDINATE, "Posição fora do quadro.");
        requireWithin(node.width(), MIN_SIZE, MAX_SIZE, "Tamanho de forma inválido.");
        requireWithin(node.height(), MIN_SIZE, MAX_SIZE, "Tamanho de forma inválido.");
        requireLabel(node.label(), MAX_NODE_LABEL);
    }

    private static void requireEdge(BoardDocument.Edge edge, Set<String> nodeIds) {
        require(edge != null, "Há uma ligação vazia no desenho.");
        requireId(edge.id());
        require(isNode(edge.source(), nodeIds) && isNode(edge.target(), nodeIds),
                "Há uma ligação para uma forma que não está no desenho.");
        require(edge.dashed() != null, "Toda ligação precisa dizer se é tracejada.");
        requireLabel(edge.label(), MAX_EDGE_LABEL);
    }

    private static boolean isNode(String id, Set<String> nodeIds) {
        return id != null && nodeIds.contains(id);
    }

    private static void requireId(String id) {
        require(id != null && ID.matcher(id).matches(), "Id inválido no desenho.");
    }

    /** A comparação é escrita assim para que NaN também seja recusado. */
    private static void requireWithin(Double value, double min, double max, String message) {
        require(value != null && value >= min && value <= max, message);
    }

    private static void requireLabel(String label, int max) {
        require(label == null || label.length() <= max, "Um texto do desenho passou de " + max + " caracteres.");
        require(StorableText.Validator.accepts(label), "Há caracteres inválidos em um texto do desenho.");
    }

    private static void require(boolean condition, String message) {
        if (!condition) {
            throw new InvalidRequestException(message);
        }
    }
}
