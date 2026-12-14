package br.com.pietroalves.dev.ritmo.google.dto;

import java.time.Instant;

/**
 * Um evento do Google Calendar, só com o que a agenda mostra (não buscamos convidados nem descrição).
 *
 * @param id       id do evento no Google
 * @param title    título
 * @param start    início
 * @param end      término
 * @param allDay   dia inteiro
 * @param location local (pode ser nulo)
 */
public record GoogleEvent(String id, String title, Instant start, Instant end, boolean allDay, String location) {}
