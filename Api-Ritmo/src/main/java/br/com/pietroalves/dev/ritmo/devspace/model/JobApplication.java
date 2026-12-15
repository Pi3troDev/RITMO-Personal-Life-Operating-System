package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.devspace.dto.JobRequest;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** Uma vaga que o usuário está acompanhando. */
@Entity
@Table(name = "dev_jobs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String company;

    private String role;

    private String link;

    private JobStatus status;

    private LocalDate appliedOn;

    private String notes;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public JobApplication(UUID userId) {
        this.userId = userId;
    }

    /** Aplica o formulário inteiro: o que não veio volta ao padrão. */
    public void change(JobRequest request) {
        this.company = request.company().strip();
        this.role = request.role().strip();
        this.link = request.link();
        this.status = request.status();
        this.appliedOn = request.appliedOn();
        this.notes = TextDefaults.orEmpty(request.notes());
    }
}
