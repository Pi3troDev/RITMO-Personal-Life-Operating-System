package br.com.pietroalves.dev.ritmo.notification.model;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Um aviso calculado na leitura; não é gravado no banco.
 *
 * <p>A {@link #key()} identifica o aviso <em>dentro de um período</em>: enquanto o período é o mesmo, o
 * que a pessoa leu ou dispensou continua valendo; num período novo o aviso volta.
 *
 * @param ref identificador do item de origem
 * @param period o período em que ler ou dispensar vale (o dia, o mês ou o prazo)
 * @param date o dia do item (prazo, compromisso ou vencimento)
 * @param time o horário, no fuso da pessoa; nulo quando o item vale o dia todo
 * @param overdue se o prazo já passou
 */
public record Notice(
        NoticeType type,
        String ref,
        String period,
        String title,
        LocalDate date,
        LocalTime time,
        boolean overdue) {

    public String key() {
        return type.value() + ":" + ref + ":" + period;
    }
}
