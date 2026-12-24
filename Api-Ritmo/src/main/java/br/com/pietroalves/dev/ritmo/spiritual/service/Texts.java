package br.com.pietroalves.dev.ritmo.spiritual.service;

/** Apara o que a pessoa digitou; campo opcional ausente vira texto vazio. */
final class Texts {

    private Texts() {}

    static String clean(String text) {
        return text == null ? "" : text.strip();
    }
}
