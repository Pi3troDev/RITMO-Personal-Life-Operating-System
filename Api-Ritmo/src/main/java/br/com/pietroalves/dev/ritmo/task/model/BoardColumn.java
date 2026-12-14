package br.com.pietroalves.dev.ritmo.task.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/** Coluna de um quadro ("A fazer", "Em andamento"...). O status das tarefas vem da categoria dela. */
@Entity
@Table(name = "board_columns")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BoardColumn {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private UUID boardId;

    private String name;

    private StatusCategory statusCategory;

    private double position;

    @CreationTimestamp
    private Instant createdAt;

    public BoardColumn(UUID userId, UUID boardId, String name, StatusCategory statusCategory, double position) {
        this.userId = userId;
        this.boardId = boardId;
        this.name = name;
        this.statusCategory = statusCategory;
        this.position = position;
    }
}
