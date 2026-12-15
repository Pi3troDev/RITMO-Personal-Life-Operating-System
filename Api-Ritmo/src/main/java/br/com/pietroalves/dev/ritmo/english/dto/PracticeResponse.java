package br.com.pietroalves.dev.ritmo.english.dto;

import br.com.pietroalves.dev.ritmo.english.model.PracticeLog;
import br.com.pietroalves.dev.ritmo.english.model.PracticeSkill;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Uma prática registrada. */
public record PracticeResponse(
        UUID id, LocalDate date, PracticeSkill skill, int minutes, String note, Instant createdAt) {

    public static PracticeResponse from(PracticeLog log) {
        return new PracticeResponse(
                log.getId(), log.getDay(), log.getSkill(), log.getMinutes(), log.getNote(), log.getCreatedAt());
    }
}
