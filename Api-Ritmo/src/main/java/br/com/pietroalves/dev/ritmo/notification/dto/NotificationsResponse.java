package br.com.pietroalves.dev.ritmo.notification.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * A central de avisos.
 *
 * @param unread quantos dos itens ainda não foram lidos
 * @param truncated se algum tipo tinha mais avisos do que o limite mostrado
 */
public record NotificationsResponse(
        LocalDate today, List<NoticeResponse> items, int unread, boolean truncated) {}
