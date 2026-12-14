package br.com.pietroalves.dev.ritmo.agenda.service;

import br.com.pietroalves.dev.ritmo.agenda.dto.AgendaItem;
import br.com.pietroalves.dev.ritmo.agenda.model.EventStatus;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Marca os blocos que se cruzam no tempo. Blocos cancelados e de dia inteiro nunca contam como conflito.
 */
final class ConflictDetector {

    private ConflictDetector() {}

    /**
     * @param sorted blocos já ordenados pelo início
     * @return os mesmos blocos, na mesma ordem, com {@code conflict = true} nos que se cruzam
     */
    static List<AgendaItem> flag(List<AgendaItem> sorted) {
        List<Integer> timed = new ArrayList<>();
        for (int i = 0; i < sorted.size(); i++) {
            AgendaItem item = sorted.get(i);
            if (item.status() != EventStatus.CANCELLED && !item.allDay()) {
                timed.add(i);
            }
        }

        Set<Integer> conflicting = new HashSet<>();
        for (int a = 0; a < timed.size(); a++) {
            AgendaItem first = sorted.get(timed.get(a));
            for (int b = a + 1; b < timed.size(); b++) {
                AgendaItem second = sorted.get(timed.get(b));
                // Ordenados pelo início: se o próximo começa depois que este termina, os seguintes também.
                if (!second.start().isBefore(first.end())) {
                    break;
                }
                conflicting.add(timed.get(a));
                conflicting.add(timed.get(b));
            }
        }

        List<AgendaItem> result = new ArrayList<>(sorted.size());
        for (int i = 0; i < sorted.size(); i++) {
            result.add(conflicting.contains(i) ? sorted.get(i).withConflict() : sorted.get(i));
        }
        return result;
    }
}
