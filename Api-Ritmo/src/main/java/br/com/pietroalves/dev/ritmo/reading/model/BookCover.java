package br.com.pietroalves.dev.ritmo.reading.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A capa de um livro (no máximo uma), já regravada como JPEG pelo servidor. */
@Entity
@Table(name = "book_covers")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BookCover {

    @Id
    private UUID bookId;

    private byte[] data;

    public BookCover(UUID bookId) {
        this.bookId = bookId;
    }

    public void replace(byte[] jpeg) {
        this.data = jpeg.clone();
    }
}
