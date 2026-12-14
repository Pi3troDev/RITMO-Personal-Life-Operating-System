package br.com.pietroalves.dev.ritmo.agenda.model;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Regra de repetição de um evento, no padrão RRULE (RFC 5545), mas só com o que a agenda precisa.
 *
 * <p>Aceita {@code FREQ=DAILY}, {@code FREQ=WEEKLY} e {@code FREQ=WEEKLY;BYDAY=MO,TU,...}. Qualquer outra
 * coisa é recusada: isso é segurança, porque uma regra arbitrária poderia gerar uma quantidade absurda de
 * ocorrências para calcular.
 */
public final class Recurrence {

    private static final Map<String, DayOfWeek> DAY_CODES = Map.of(
            "MO", DayOfWeek.MONDAY,
            "TU", DayOfWeek.TUESDAY,
            "WE", DayOfWeek.WEDNESDAY,
            "TH", DayOfWeek.THURSDAY,
            "FR", DayOfWeek.FRIDAY,
            "SA", DayOfWeek.SATURDAY,
            "SU", DayOfWeek.SUNDAY);

    private static final String INVALID = "Repetição inválida. Use diária, semanal ou dias úteis.";

    private final boolean weekly;
    /** Vazio em regra semanal = repete no mesmo dia da semana do primeiro evento. */
    private final Set<DayOfWeek> days;

    private Recurrence(boolean weekly, Set<DayOfWeek> days) {
        this.weekly = weekly;
        this.days = days;
    }

    /**
     * Lê uma regra de texto.
     *
     * @param rule regra RRULE, ou nula/vazia para "não repete"
     * @return a regra, ou {@code null} se o evento não repete
     * @throws InvalidRequestException se a regra não for uma das aceitas
     */
    public static Recurrence parse(String rule) {
        if (rule == null || rule.isBlank()) {
            return null;
        }
        Map<String, String> parts = new HashMap<>();
        for (String part : rule.strip().toUpperCase(Locale.ROOT).split(";", -1)) {
            String[] keyValue = part.split("=", -1);
            boolean known = keyValue.length == 2 && (keyValue[0].equals("FREQ") || keyValue[0].equals("BYDAY"));
            if (!known || keyValue[1].isEmpty() || parts.put(keyValue[0], keyValue[1]) != null) {
                throw new InvalidRequestException(INVALID);
            }
        }
        String freq = parts.get("FREQ");
        if ("DAILY".equals(freq) && !parts.containsKey("BYDAY")) {
            return new Recurrence(false, Set.of());
        }
        if (!"WEEKLY".equals(freq)) {
            throw new InvalidRequestException(INVALID);
        }
        return new Recurrence(true, parseDays(parts.get("BYDAY")));
    }

    private static Set<DayOfWeek> parseDays(String byDay) {
        if (byDay == null) {
            return Set.of();
        }
        Set<DayOfWeek> result = EnumSet.noneOf(DayOfWeek.class);
        Set<String> seen = new HashSet<>();
        for (String code : byDay.split(",", -1)) {
            DayOfWeek day = DAY_CODES.get(code);
            if (day == null || !seen.add(code)) {
                throw new InvalidRequestException(INVALID);
            }
            result.add(day);
        }
        return result;
    }

    /**
     * Diz se o evento acontece em um dia.
     *
     * @param day      o dia que se quer saber
     * @param firstDay o dia do primeiro evento da série (a série nunca começa antes dele)
     */
    public boolean occursOn(LocalDate day, LocalDate firstDay) {
        if (day.isBefore(firstDay)) {
            return false;
        }
        if (!weekly) {
            return true;
        }
        return days.isEmpty() ? day.getDayOfWeek() == firstDay.getDayOfWeek() : days.contains(day.getDayOfWeek());
    }
}
