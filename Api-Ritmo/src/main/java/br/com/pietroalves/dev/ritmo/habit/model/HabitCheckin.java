package br.com.pietroalves.dev.ritmo.habit.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O registro de um hábito em um dia. */
@Entity
@Table(name = "habit_checkins")
@IdClass(HabitCheckin.Key.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class HabitCheckin {

    @Id
    private UUID habitId;

    @Id
    @Column(name = "day")
    private LocalDate day;

    private CheckinStatus status;

    private Integer amount;

    /** Chave composta: hábito e dia. */
    public record Key(UUID habitId, LocalDate day) implements Serializable {}
}
