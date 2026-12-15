package br.com.pietroalves.dev.ritmo.devspace.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** Um quadro de fluxos e rascunhos. O desenho chega aqui já validado, como JSON. */
@Entity
@Table(name = "dev_boards")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DevBoard {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String name;

    private String document;

    private int nodeCount;

    /** Sobe a cada gravação; o banco recusa gravar por cima de uma versão que já mudou. */
    @Version
    private long version;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public DevBoard(UUID userId) {
        this.userId = userId;
    }

    public void change(String newName, String newDocument, int newNodeCount) {
        this.name = newName.strip();
        this.document = newDocument;
        this.nodeCount = newNodeCount;
    }
}
