package br.com.pietroalves.dev.ritmo.health.dto;

import java.time.LocalDate;

/** O total de água de um dia. */
public record WaterResponse(LocalDate date, int totalMl) {}
