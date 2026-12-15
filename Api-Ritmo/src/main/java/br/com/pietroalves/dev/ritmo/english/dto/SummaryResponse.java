package br.com.pietroalves.dev.ritmo.english.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDate;
import java.util.List;

/**
 * O painel do Centro de Inglês de um dia.
 *
 * @param streak dias seguidos com revisão ou prática, terminando em {@code date} (se hoje ainda não tem
 *               nada, termina ontem)
 * @param days   os últimos 84 dias terminando em {@code date}, do mais antigo ao mais novo
 */
public record SummaryResponse(
        LocalDate date, Today today, Week week, int streak, Cards cards, List<Day> days) {

    /** O que se fez no dia. */
    public record Today(long reviews, long minutes) {}

    /**
     * A semana de segunda a domingo.
     *
     * @param start        a segunda-feira
     * @param totalMinutes soma dos minutos das quatro habilidades
     * @param goalMinutes  a meta das configurações; nulo se o usuário a desligou
     * @param classMinutes minutos de aulas, que já estão contados em "falar"
     */
    public record Week(
            LocalDate start,
            Skills minutesBySkill,
            long totalMinutes,
            Integer goalMinutes,
            long classMinutes) {}

    /** Minutos por habilidade. */
    public record Skills(long listening, long reading, long speaking, long writing) {}

    /**
     * Os cartões por situação.
     *
     * @param newCards  nunca acertados (reps 0)
     * @param learning  em aprendizado: nem novos, nem dominados
     * @param mastered  intervalo de 21 dias ou mais
     * @param dueToday  para revisar até o dia, os atrasados incluídos
     */
    public record Cards(
            long total, @JsonProperty("new") long newCards, long learning, long mastered, long dueToday) {}

    /** Os números de um dia. */
    public record Day(LocalDate date, long minutes, long reviews) {}
}
