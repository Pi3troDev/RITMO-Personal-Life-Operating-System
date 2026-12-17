package br.com.pietroalves.dev.ritmo.reading.dto;

import br.com.pietroalves.dev.ritmo.reading.model.ReadingLog;
import java.time.LocalDate;
import java.util.UUID;

/** A leitura de um livro em um dia. */
public record ReadingLogResponse(UUID id, LocalDate date, int startPage, int endPage, int pages) {

    public static ReadingLogResponse from(ReadingLog log) {
        return new ReadingLogResponse(
                log.getId(), log.getReadOn(), log.getStartPage(), log.getEndPage(), log.pages());
    }
}
