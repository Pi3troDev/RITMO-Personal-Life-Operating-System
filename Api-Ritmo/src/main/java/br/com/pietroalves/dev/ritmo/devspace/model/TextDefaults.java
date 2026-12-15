package br.com.pietroalves.dev.ritmo.devspace.model;

import java.util.List;

/** O que vale quando um campo opcional não é enviado. */
final class TextDefaults {

    private TextDefaults() {}

    static String orEmpty(String text) {
        return text == null ? "" : text;
    }

    static List<String> stripped(List<String> items) {
        return items == null ? List.of() : items.stream().map(String::strip).toList();
    }
}
