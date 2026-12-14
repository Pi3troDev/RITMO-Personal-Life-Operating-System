package br.com.pietroalves.dev.ritmo.google.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** A ligação de um usuário com a conta Google dele. O refresh token fica cifrado (veja {@link TokenCipher}). */
@Entity
@Table(name = "google_connections")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GoogleConnection {

    @Id
    private UUID userId;

    @Setter
    private String googleEmail;

    @Setter
    private String refreshTokenEnc;

    @Setter
    private String scope;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public GoogleConnection(UUID userId, String googleEmail, String refreshTokenEnc, String scope) {
        this.userId = userId;
        this.googleEmail = googleEmail;
        this.refreshTokenEnc = refreshTokenEnc;
        this.scope = scope;
    }
}
