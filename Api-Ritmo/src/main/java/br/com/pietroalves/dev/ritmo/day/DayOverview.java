package br.com.pietroalves.dev.ritmo.day;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * O dia inteiro numa resposta só.
 *
 * @param focusTaskIds as prioridades escolhidas (até 3), na ordem
 * @param reflection   sempre nulo por enquanto: a reflexão do dia vem na próxima etapa
 */
public record DayOverview(
        LocalDate date, List<UUID> focusTaskIds, List<DayItem> items, Summary summary, Object reflection) {

    /**
     * Os números do topo. Hábitos, objetivos e tempo registrado ainda não têm backend e vêm zerados.
     *
     * @param plannedMinutes  soma das durações do que está planejado
     * @param capacityMinutes capacidade diária das preferências
     * @param completionRate  tarefas concluídas ÷ tarefas do dia, de 0 a 1
     */
    public record Summary(
            int eventsCount,
            int tasksPending,
            int tasksDone,
            int habitsScheduled,
            int habitsDone,
            int activeGoals,
            int plannedMinutes,
            int spentMinutes,
            int capacityMinutes,
            double completionRate) {}
}
