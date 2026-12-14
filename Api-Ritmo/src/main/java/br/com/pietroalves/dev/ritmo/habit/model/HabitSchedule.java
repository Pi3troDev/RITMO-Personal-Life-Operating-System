package br.com.pietroalves.dev.ritmo.habit.model;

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

/** Os dias previstos a partir de uma data. */
@Entity
@Table(name = "habit_schedules")
@IdClass(HabitSchedule.Key.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class HabitSchedule {

    @Id
    private UUID habitId;

    @Id
    private LocalDate validFrom;

    private int weekdays;

    /** Chave composta: hábito e início da vigência. */
    public record Key(UUID habitId, LocalDate validFrom) implements Serializable {}
}
