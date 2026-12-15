package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.common.PaletteColor;
import br.com.pietroalves.dev.ritmo.devspace.model.NodeType;
import java.util.List;
import tools.jackson.databind.annotation.JsonSerialize;

/**
 * O desenho de um quadro. As regras são conferidas pelo {@code BoardDocumentValidator}, que para no
 * primeiro erro: um desenho enorme e todo inválido não gera milhões de mensagens.
 */
public record BoardDocument(List<Node> nodes, List<Edge> edges) {

    /** Um quadro em branco. */
    public static BoardDocument empty() {
        return new BoardDocument(List.of(), List.of());
    }

    /** Uma forma no quadro. */
    public record Node(
            String id,
            NodeType type,
            @JsonSerialize(using = CompactNumberSerializer.class) Double x,
            @JsonSerialize(using = CompactNumberSerializer.class) Double y,
            @JsonSerialize(using = CompactNumberSerializer.class) Double width,
            @JsonSerialize(using = CompactNumberSerializer.class) Double height,
            String label,
            PaletteColor color) {

        /** Forma sem texto vale texto vazio. */
        public Node {
            label = label == null ? "" : label;
        }
    }

    /** Uma ligação entre duas formas. */
    public record Edge(String id, String source, String target, String label, Boolean dashed) {}
}
