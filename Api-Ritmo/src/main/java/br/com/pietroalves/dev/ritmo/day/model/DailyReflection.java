package br.com.pietroalves.dev.ritmo.day.model;

import br.com.pietroalves.dev.ritmo.day.dto.ReflectionRequest;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O que o usuário escreveu sobre um dia. */
@Entity
@Table(name = "daily_reflections")
@IdClass(DailyReflection.Key.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DailyReflection {

    @Id
    private UUID userId;

    @Id
    @Column(name = "day")
    private LocalDate day;

    private String accomplished;

    private String pending;

    private String learned;

    private String improve;

    private Mood mood;

    private Instant updatedAt;

    public DailyReflection(UUID userId, LocalDate day) {
        this.userId = userId;
        this.day = day;
    }

    public void write(ReflectionRequest request, Instant now) {
        this.accomplished = request.accomplished();
        this.pending = request.pending();
        this.learned = request.learned();
        this.improve = request.improve();
        this.mood = request.mood();
        this.updatedAt = now;
    }

    /** Chave composta: usuário e dia. */
    public record Key(UUID userId, LocalDate day) implements Serializable {}
}
