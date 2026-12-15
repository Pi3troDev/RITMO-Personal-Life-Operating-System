package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Grava {@link JobStatus} como texto. */
@Converter(autoApply = true)
public class JobStatusConverter extends DbEnumConverter<JobStatus> {

    public JobStatusConverter() {
        super(JobStatus.class);
    }
}
