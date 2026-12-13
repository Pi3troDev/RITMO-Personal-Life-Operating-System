package br.com.pietroalves.dev.ritmo.habit;

import java.util.UUID;

/**
 * Um hábito previsto para um dia, como o Meu Dia precisa.
 *
 * @param status o registro do dia; nulo quando ainda não há
 */
public record DayHabit(UUID id, String name, UUID areaId, CheckinStatus status) {}
