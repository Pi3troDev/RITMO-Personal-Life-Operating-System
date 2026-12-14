package br.com.pietroalves.dev.ritmo.goal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Um marco novo. */
public record CreateMilestoneRequest(@NotBlank @Size(max = 200) String title, LocalDate dueDate) {}
