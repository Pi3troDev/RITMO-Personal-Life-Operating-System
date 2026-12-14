package br.com.pietroalves.dev.ritmo.day.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * As prioridades do dia.
 *
 * @param taskIds até 3 tarefas, na ordem; lista vazia limpa o foco
 */
public record SetFocusRequest(
        @NotNull @Size(max = 3, message = "Escolha até 3 prioridades.") List<@NotNull UUID> taskIds) {}
