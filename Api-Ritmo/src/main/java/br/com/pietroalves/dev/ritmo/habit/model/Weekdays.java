package br.com.pietroalves.dev.ritmo.habit.model;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.stream.IntStream;

/** Dias da semana guardados como bits (0 = domingo ... 6 = sábado). */
public final class Weekdays {

    private Weekdays() {
    }

    static int toMask(Collection<Integer> days) {
        return days.stream().reduce(0, (mask, day) -> mask | (1 << day));
    }

    public static List<Integer> fromMask(int mask) {
        return IntStream.range(0, 7).filter(day -> (mask & (1 << day)) != 0).boxed().toList();
    }

    static boolean contains(int mask, LocalDate date) {
        return (mask & (1 << (date.getDayOfWeek().getValue() % 7))) != 0;
    }
}
