package br.com.pietroalves.dev.ritmo.devspace.dto;

import br.com.pietroalves.dev.ritmo.devspace.model.JobApplication;
import br.com.pietroalves.dev.ritmo.devspace.model.JobStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Uma vaga acompanhada. */
public record JobResponse(
        UUID id,
        String company,
        String role,
        String link,
        JobStatus status,
        LocalDate appliedOn,
        String notes,
        Instant createdAt,
        Instant updatedAt) {

    public static JobResponse from(JobApplication job) {
        return new JobResponse(
                job.getId(),
                job.getCompany(),
                job.getRole(),
                job.getLink(),
                job.getStatus(),
                job.getAppliedOn(),
                job.getNotes(),
                job.getCreatedAt(),
                job.getUpdatedAt());
    }
}
