package br.com.pietroalves.dev.ritmo.devspace.model;

import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import java.time.LocalDate;

/** Barra datas absurdas (ex.: ano 999999999), que o banco não guarda. */
public final class DevDates {

    private static final int FIRST_YEAR = 1900;
    private static final int LAST_YEAR = 2200;

    private DevDates() {}

    /** @param date nulo é aceito: o campo é opcional */
    public static void requireReasonable(LocalDate date) {
        if (date != null && (date.getYear() < FIRST_YEAR || date.getYear() > LAST_YEAR)) {
            throw new InvalidRequestException("Data fora do intervalo aceito.");
        }
    }
}
