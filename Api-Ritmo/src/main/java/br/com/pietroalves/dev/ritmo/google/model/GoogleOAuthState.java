package br.com.pietroalves.dev.ritmo.google.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Uma tentativa de conexão em andamento: o "state" (só o hash) de uso único, quem pediu e o segredo PKCE.
 * Vive poucos minutos e é apagada assim que a volta do Google é processada.
 */
@Entity
@Table(name = "google_oauth_states")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GoogleOAuthState {

    @Id
    private String stateHash;

    private UUID userId;

    private String codeVerifierEnc;

    private Instant expiresAt;

    public GoogleOAuthState(String stateHash, UUID userId, String codeVerifierEnc, Instant expiresAt) {
        this.stateHash = stateHash;
        this.userId = userId;
        this.codeVerifierEnc = codeVerifierEnc;
        this.expiresAt = expiresAt;
    }
}
