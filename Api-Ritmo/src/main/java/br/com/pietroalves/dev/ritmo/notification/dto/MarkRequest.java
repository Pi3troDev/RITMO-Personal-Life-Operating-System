package br.com.pietroalves.dev.ritmo.notification.dto;

import br.com.pietroalves.dev.ritmo.notification.model.NoticeAction;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Marcar um aviso como lido ou dispensado. */
public record MarkRequest(@NotBlank @Size(max = 80) String key, @NotNull NoticeAction state) {}
