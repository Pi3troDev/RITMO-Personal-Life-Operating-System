package br.com.pietroalves.dev.ritmo.finance.model;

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

/** Uma categoria de entrada ou de saída. O tipo não muda depois de criada. */
@Entity
@Table(name = "finance_categories")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FinanceCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    private String name;

    private CategoryKind kind;

    @CreationTimestamp
    private Instant createdAt;

    public FinanceCategory(UUID userId, String name, CategoryKind kind) {
        this.userId = userId;
        this.kind = kind;
        rename(name);
    }

    public void rename(String newName) {
        this.name = newName.strip();
    }
}
