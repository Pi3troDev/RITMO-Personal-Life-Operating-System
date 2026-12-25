package br.com.pietroalves.dev.ritmo.notification.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;

/** As preferências por inteiro: o PUT substitui tudo, por isso nada é opcional. */
public record PreferencesRequest(
        @NotNull Boolean tasks,
        @NotNull Boolean events,
        @NotNull Boolean english,
        @NotNull Boolean habits,
        @NotNull Boolean bills,
        @NotNull Boolean goals,
        @NotNull Boolean financeGoals,
        @NotNull @JsonFormat(pattern = "HH:mm") LocalTime dayStart) {}
