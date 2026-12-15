package br.com.pietroalves.dev.ritmo.english.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * O estado de revisão de um cartão.
 *
 * @param ease         facilidade, sempre com 2 casas decimais, de 1,30 a 3,00
 * @param intervalDays dias até a próxima revisão; 0 é um cartão novo (ou que errou)
 * @param reps         acertos seguidos desde o último erro
 * @param lapses       quantas vezes errou
 * @param dueOn        o dia em que volta para revisão
 */
public record CardState(BigDecimal ease, int intervalDays, int reps, int lapses, LocalDate dueOn) {

    /** Dias de intervalo a partir dos quais o cartão conta como "dominado". */
    public static final int MASTERED_AFTER_DAYS = 21;
}
