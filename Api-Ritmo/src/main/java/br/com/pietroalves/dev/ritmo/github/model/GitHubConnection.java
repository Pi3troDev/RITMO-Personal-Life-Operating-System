package br.com.pietroalves.dev.ritmo.github.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** A ligação de um usuário com a conta GitHub dele. Os tokens ficam cifrados. */
@Entity
@Table(name = "github_connections")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GitHubConnection {

    @Id
    private UUID userId;

    private String login;

    private String accessTokenEnc;

    private Instant accessExpiresAt;

    private String refreshTokenEnc;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public GitHubConnection(UUID userId) {
        this.userId = userId;
    }

    public void rename(String newLogin) {
        this.login = newLogin;
    }

    /** Guarda um novo par de tokens (o anterior deixa de valer no GitHub). */
    public void replaceTokens(String newAccessEnc, Instant newExpiresAt, String newRefreshEnc) {
        this.accessTokenEnc = newAccessEnc;
        this.accessExpiresAt = newExpiresAt;
        this.refreshTokenEnc = newRefreshEnc;
    }
}
