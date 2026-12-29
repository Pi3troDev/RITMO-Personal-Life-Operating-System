package br.com.pietroalves.dev.ritmo.notification.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** O que a pessoa fez com um aviso. Só a chave é guardada, nunca o texto do aviso. */
@Entity
@Table(name = "notification_states")
@IdClass(NotificationState.Key.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class NotificationState {

    @Id
    private UUID userId;

    @Id
    private String noticeKey;

    private boolean dismissed;

    private Instant markedAt;

    /** Chave composta: a pessoa e o aviso. */
    public record Key(UUID userId, String noticeKey) implements Serializable {}

    /** Dispensar vale o período todo: marcar como lido depois não traz o aviso de volta. */
    public void mark(NoticeAction action, Instant now) {
        this.dismissed = dismissed || action == NoticeAction.DISMISSED;
        this.markedAt = now;
    }
}
