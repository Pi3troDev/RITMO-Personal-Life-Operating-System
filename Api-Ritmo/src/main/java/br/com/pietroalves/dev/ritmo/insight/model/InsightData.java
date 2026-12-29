package br.com.pietroalves.dev.ritmo.insight.model;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Set;

/**
 * Os registros de uma pessoa que as regras leem, já em dias do fuso dela.
 *
 * @param today       hoje no fuso do usuário
 * @param completions o dia de cada tarefa concluída
 * @param habits      agenda e marcações de cada hábito
 * @param sleep       minutos dormidos por dia em que acordou
 * @param goodMood    por dia com humor registrado, se foi "bom" ou "ótimo"
 * @param agenda      cada compromisso com horário que já terminou
 * @param expenses    despesas lançadas
 * @param studies     sessões de estudo
 * @param reading     páginas lidas por livro e dia
 */
public record InsightData(
        LocalDate today,
        List<LocalDate> completions,
        List<HabitLog> habits,
        Map<LocalDate, Integer> sleep,
        Map<LocalDate, Boolean> goodMood,
        List<AreaTime> agenda,
        List<Expense> expenses,
        List<Amount> studies,
        List<Amount> reading) {

    /**
     * Um hábito.
     *
     * @param schedule dias previstos (bits) a partir de cada data
     * @param done     dias marcados como feitos
     * @param skipped  dias de folga, que não entram na conta
     */
    public record HabitLog(NavigableMap<LocalDate, Integer> schedule, Set<LocalDate> done, Set<LocalDate> skipped) {}

    /** Um compromisso: a área (nome) e a duração. */
    public record AreaTime(String area, int minutes) {}

    /** Uma despesa. */
    public record Expense(LocalDate date, String category, long cents) {}

    /** Uma quantidade num dia: minutos de estudo ou páginas lidas. */
    public record Amount(LocalDate date, int amount) {}
}
