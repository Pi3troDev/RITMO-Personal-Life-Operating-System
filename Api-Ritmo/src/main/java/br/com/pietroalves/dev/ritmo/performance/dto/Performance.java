package br.com.pietroalves.dev.ritmo.performance.dto;

import br.com.pietroalves.dev.ritmo.day.model.Mood;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * O que aconteceu em um período. São contagens para informar; não há nota nem meta.
 *
 * @param days              um item por dia do período, na ordem
 * @param areas             conclusões por área, da maior para a menor
 * @param previousTasksDone concluídas no período anterior
 * @param comparedToDate    verdadeiro quando o período atual ainda não acabou, e a comparação conta o
 *                          anterior só até o mesmo dia
 */
public record Performance(
        LocalDate from,
        LocalDate to,
        List<Day> days,
        List<Area> areas,
        int previousTasksDone,
        boolean comparedToDate) {

    /**
     * Um dia.
     *
     * @param tasksDone tarefas concluídas
     * @param events    compromissos (inclusive do Google)
     * @param mood      humor registrado; nulo sem registro
     */
    public record Day(LocalDate date, int tasksDone, int events, Mood mood) {}

    /**
     * Esforço em uma área.
     *
     * @param areaId  nulo para tarefas sem área
     * @param minutes soma das estimativas das concluídas
     */
    public record Area(UUID areaId, int tasksDone, int minutes) {}
}
