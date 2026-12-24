package br.com.pietroalves.dev.ritmo.health.model;

import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import java.time.LocalDate;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O total de água de um dia. Gravado por upsert no repositório. */
@Entity
@Table(name = "water_days")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WaterDay {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private LocalDate drankOn;

    private int totalMl;

    public WaterDay(UUID userId, LocalDate drankOn, int totalMl) {
        this.userId = userId;
        this.drankOn = drankOn;
        this.totalMl = totalMl;
    }
}
