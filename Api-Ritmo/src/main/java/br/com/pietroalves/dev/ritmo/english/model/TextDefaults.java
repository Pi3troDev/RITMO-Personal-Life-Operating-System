package br.com.pietroalves.dev.ritmo.english.model;

import java.util.List;

/** O que vale quando um campo opcional não é enviado, e a limpeza dos textos. */
final class TextDefaults {

    private TextDefaults() {}

    /** Ausente vale vazio; as pontas em branco saem. */
    static String orEmpty(String text) {
        return text == null ? "" : text.strip();
    }

    /** Ausente vale nulo; texto em branco também. */
    static String orNull(String text) {
        String stripped = orEmpty(text);
        return stripped.isEmpty() ? null : stripped;
    }

    static List<String> stripped(List<String> items) {
        return items == null ? List.of() : items.stream().map(String::strip).toList();
    }
}
