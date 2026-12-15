package br.com.pietroalves.dev.ritmo.english.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.english.dto.CardRequest;
import br.com.pietroalves.dev.ritmo.english.dto.CardResponse;
import br.com.pietroalves.dev.ritmo.english.dto.ReviewRequest;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCalendar;
import br.com.pietroalves.dev.ritmo.english.model.EnglishCard;
import br.com.pietroalves.dev.ritmo.english.repository.EnglishCardRepository;
import br.com.pietroalves.dev.ritmo.english.repository.ReviewDayRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os cartões de vocabulário e as revisões, sempre filtrados pelo dono. */
@Service
public class EnglishCardService {

    static final int MAX_PER_USER = 3000;

    /** Quantos dias para trás uma revisão pode ser registrada. */
    static final int REVIEW_DAYS_BACK = 7;

    /** E quantos para a frente (folga para fusos horários diferentes entre o navegador e o servidor). */
    static final int REVIEW_DAYS_AHEAD = 1;

    private final EnglishCardRepository cards;
    private final ReviewDayRepository reviewDays;
    private final EnglishToday today;

    public EnglishCardService(EnglishCardRepository cards, ReviewDayRepository reviewDays, EnglishToday today) {
        this.cards = cards;
        this.reviewDays = reviewDays;
        this.today = today;
    }

    /**
     * @param due se vier, só os cartões para revisar até essa data (até 200, os mais atrasados primeiro);
     *            sem ela, todos, os mais novos primeiro
     */
    @Transactional(readOnly = true)
    public List<CardResponse> list(UUID userId, LocalDate due) {
        List<EnglishCard> found = due == null
                ? cards.findByUserIdOrderByCreatedAtDescIdDesc(userId)
                : cards.findTop200ByUserIdAndDueOnLessThanEqualOrderByDueOnAscCreatedAtAscIdAsc(
                        userId, EnglishCalendar.requireReasonable(due));
        return found.stream().map(CardResponse::from).toList();
    }

    @Transactional
    public CardResponse create(UUID userId, CardRequest request) {
        if (cards.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " cartões. Exclua um para criar outro.");
        }
        requireValid(request);
        if (cards.termExists(userId, request.term().strip())) {
            throw duplicated();
        }
        EnglishCard card = new EnglishCard(userId, today.of(userId));
        card.change(request);
        return CardResponse.from(cards.saveAndFlush(card));
    }

    /** Troca os campos editáveis; o estado da revisão fica como está. */
    @Transactional
    public CardResponse update(UUID userId, UUID cardId, CardRequest request) {
        EnglishCard card = require(userId, cardId);
        requireValid(request);
        if (cards.termExistsExcept(userId, request.term().strip(), cardId)) {
            throw duplicated();
        }
        card.change(request);
        cards.flush(); // um termo repetido que escapou da checagem vira 409 aqui, não depois da resposta
        return CardResponse.from(card);
    }

    @Transactional
    public void delete(UUID userId, UUID cardId) {
        cards.delete(require(userId, cardId));
    }

    /** Aplica a revisão e soma 1 ao contador do dia da revisão. */
    @Transactional
    public CardResponse review(UUID userId, UUID cardId, ReviewRequest request) {
        LocalDate date = EnglishCalendar.requireReasonable(request.date());
        LocalDate now = today.of(userId);
        if (date.isAfter(now.plusDays(REVIEW_DAYS_AHEAD)) || date.isBefore(now.minusDays(REVIEW_DAYS_BACK))) {
            throw new InvalidRequestException("A data da revisão deve ser de até " + REVIEW_DAYS_BACK
                    + " dias atrás a " + REVIEW_DAYS_AHEAD + " dia à frente.");
        }
        EnglishCard card = cards.findForUpdate(cardId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cartão não encontrado."));
        card.review(request.grade(), date);
        reviewDays.increment(userId, date);
        return CardResponse.from(card);
    }

    private static void requireValid(CardRequest request) {
        List<String> tags = request.tags();
        if (tags != null && tags.stream().map(String::strip).distinct().count() != tags.size()) {
            throw new InvalidRequestException("Não repita etiquetas.");
        }
    }

    private EnglishCard require(UUID userId, UUID cardId) {
        return cards.findByIdAndUserId(cardId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cartão não encontrado."));
    }

    private static ConflictException duplicated() {
        return new ConflictException("Você já tem um cartão com esse termo.");
    }
}
