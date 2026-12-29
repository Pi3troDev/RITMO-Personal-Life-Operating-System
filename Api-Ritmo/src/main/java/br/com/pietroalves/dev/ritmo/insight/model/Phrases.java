package br.com.pietroalves.dev.ritmo.insight.model;

import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** Como os números são escritos nas frases, em português. */
final class Phrases {

    static final Locale PT_BR = Locale.of("pt", "BR");
    static final DateTimeFormatter DAY_MONTH = DateTimeFormatter.ofPattern("dd/MM", PT_BR);

    private Phrases() {}

    /** 45 vira "45min"; 60 vira "1h"; 440 vira "7h20". */
    static String duration(long minutes) {
        long hours = minutes / 60;
        long rest = minutes % 60;
        if (hours == 0) {
            return rest + "min";
        }
        return rest == 0 ? hours + "h" : "%dh%02d".formatted(hours, rest);
    }

    static String money(long cents) {
        return NumberFormat.getCurrencyInstance(PT_BR).format(cents / 100.0);
    }

    static String count(long amount, String one, String many) {
        return amount + " " + (amount == 1 ? one : many);
    }

    static long percent(long part, long whole) {
        return Math.round(part * 100.0 / whole);
    }
}
