package br.com.pietroalves.dev.ritmo.day.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Uma tarefa escolhida como prioridade de um dia. */
@Entity
@Table(name = "daily_focus")
@IdClass(DailyFocus.Key.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DailyFocus {

    @Id
    private UUID userId;

    @Id
    @Column(name = "day")
    private LocalDate day;

    @Id
    private UUID taskId;

    private short position;

    public DailyFocus(UUID userId, LocalDate day, UUID taskId, short position) {
        this.userId = userId;
        this.day = day;
        this.taskId = taskId;
        this.position = position;
    }

    /** Chave composta: usuário, dia e tarefa. */
    public record Key(UUID userId, LocalDate day, UUID taskId) implements Serializable {}
}
