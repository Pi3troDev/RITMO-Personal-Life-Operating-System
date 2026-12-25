package br.com.pietroalves.dev.ritmo.insight.dto;

import br.com.pietroalves.dev.ritmo.insight.model.Pattern;
import br.com.pietroalves.dev.ritmo.insight.model.Pending;
import java.time.LocalDate;
import java.util.List;

/**
 * Os padrões calculados para o usuário.
 *
 * @param generatedOn o dia (no fuso do usuário) usado nas contas
 * @param patterns    os que têm amostra suficiente
 * @param pending     os que ainda não têm, com o que falta
 */
public record InsightsResponse(LocalDate generatedOn, List<Pattern> patterns, List<Pending> pending) {}
