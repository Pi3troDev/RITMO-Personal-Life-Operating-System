package br.com.pietroalves.dev.ritmo.english.model;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Quantas revisões o usuário fez num dia. A linha só é criada e somada pelo repositório, em uma única
 * instrução atômica; esta classe serve para ler.
 */
@Entity
@Table(name = "english_review_days")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReviewDay {

    @EmbeddedId
    private ReviewDayId id;

    private long reviews;
}
