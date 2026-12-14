package br.com.pietroalves.dev.ritmo.project.model;

import br.com.pietroalves.dev.ritmo.common.DbEnumConverter;
import jakarta.persistence.Converter;

/** Converte {@link ProjectStatus} de/para o texto do banco. */
@Converter(autoApply = true)
public class ProjectStatusConverter extends DbEnumConverter<ProjectStatus> {

    public ProjectStatusConverter() {
        super(ProjectStatus.class);
    }
}
