package br.com.pietroalves.dev.ritmo.goal.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Muda um marco: o que vier nulo fica como está. */
public record UpdateMilestoneRequest(
        @Size(max = 200) @Pattern(regexp = "(?s).*\\S.*", message = "não pode ficar em branco") String title,
        LocalDate dueDate,
        Boolean done) {}
