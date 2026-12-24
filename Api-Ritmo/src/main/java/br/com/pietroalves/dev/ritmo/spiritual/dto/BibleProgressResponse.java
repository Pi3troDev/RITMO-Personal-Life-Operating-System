package br.com.pietroalves.dev.ritmo.spiritual.dto;

import java.util.List;

/**
 * A leitura da Bíblia: os capítulos marcados e a meta.
 *
 * @param books         só os livros com algum capítulo lido
 * @param chaptersToday marcados hoje
 * @param plan          nulo se não há meta
 */
public record BibleProgressResponse(List<BookRead> books, int chaptersToday, BiblePlanResponse plan) {

    /** Os capítulos lidos de um livro. */
    public record BookRead(String book, List<Integer> chapters) {}
}
