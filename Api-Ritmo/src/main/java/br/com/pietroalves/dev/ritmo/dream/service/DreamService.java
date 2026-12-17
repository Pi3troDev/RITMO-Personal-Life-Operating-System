package br.com.pietroalves.dev.ritmo.dream.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.InvalidRequestException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.common.image.PhotoProcessor;
import br.com.pietroalves.dev.ritmo.dream.dto.DreamRequest;
import br.com.pietroalves.dev.ritmo.dream.dto.DreamResponse;
import br.com.pietroalves.dev.ritmo.dream.model.Dream;
import br.com.pietroalves.dev.ritmo.dream.repository.DreamImageStore;
import br.com.pietroalves.dev.ritmo.dream.repository.DreamRepository;
import br.com.pietroalves.dev.ritmo.goal.repository.GoalRepository;
import br.com.pietroalves.dev.ritmo.goal.service.GoalService;
import br.com.pietroalves.dev.ritmo.user.service.UserZone;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Os sonhos do mural. Tudo é filtrado pelo id do dono: o que é de outra pessoa é tratado como
 * inexistente, inclusive a foto.
 */
@Service
public class DreamService {

    static final int MAX_PER_USER = 30;

    private final DreamRepository dreams;
    private final DreamImageStore images;
    private final GoalRepository goals;
    private final GoalService goalService;
    private final UserZone zones;
    private final Clock clock;

    public DreamService(
            DreamRepository dreams,
            DreamImageStore images,
            GoalRepository goals,
            GoalService goalService,
            UserZone zones,
            Clock clock) {
        this.dreams = dreams;
        this.images = images;
        this.goals = goals;
        this.goalService = goalService;
        this.zones = zones;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<DreamResponse> list(UUID userId) {
        return respond(userId, dreams.findByUserIdOrderByCreatedAtAscIdAsc(userId));
    }

    @Transactional
    public DreamResponse create(UUID userId, DreamRequest request) {
        if (dreams.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " sonhos. Exclua um para criar outro.");
        }
        validate(userId, request);
        Dream dream = new Dream(userId);
        dream.change(request, clock.instant());
        return respond(userId, dreams.saveAndFlush(dream));
    }

    @Transactional
    public DreamResponse update(UUID userId, UUID dreamId, DreamRequest request) {
        Dream dream = require(userId, dreamId);
        validate(userId, request);
        dream.change(request, clock.instant());
        return respond(userId, dream);
    }

    @Transactional
    public void delete(UUID userId, UUID dreamId) {
        Dream dream = require(userId, dreamId);
        images.erase(dreamId);
        dreams.delete(dream);
    }

    /**
     * O sonho do dia: um dos não realizados, o mesmo durante o dia inteiro, em rodízio de um dia para o
     * outro.
     *
     * @param date o dia desejado; nulo significa hoje no fuso do usuário
     */
    @Transactional(readOnly = true)
    public Optional<DreamResponse> today(UUID userId, LocalDate date) {
        LocalDate day = date == null ? LocalDate.now(clock.withZone(zones.of(userId))) : date;
        List<Dream> pending = dreams.findByUserIdAndAchievedAtIsNullOrderByCreatedAtAscIdAsc(userId);
        if (pending.isEmpty()) {
            return Optional.empty();
        }
        int turn = (int) Math.floorMod(day.toEpochDay(), (long) pending.size());
        return Optional.of(respond(userId, pending.get(turn)));
    }

    /** Falha com 404 se o sonho não existir ou não for do usuário. */
    @Transactional(readOnly = true)
    public void requireOwned(UUID userId, UUID dreamId) {
        require(userId, dreamId);
    }

    /** Guarda uma foto que já passou pelo {@link PhotoProcessor}. */
    @Transactional
    public DreamResponse storeImage(UUID userId, UUID dreamId, byte[] jpeg) {
        Dream dream = require(userId, dreamId);
        images.write(dreamId, jpeg);
        dream.imageReplaced();
        return respond(userId, dream);
    }

    @Transactional(readOnly = true)
    public byte[] image(UUID userId, UUID dreamId) {
        require(userId, dreamId);
        return images.read(dreamId).orElseThrow(() -> new ResourceNotFoundException("Este sonho não tem foto."));
    }

    @Transactional
    public void deleteImage(UUID userId, UUID dreamId) {
        Dream dream = require(userId, dreamId);
        dream.imageRemoved();
        images.erase(dreamId);
    }

    private Dream require(UUID userId, UUID dreamId) {
        return dreams.findByIdAndUserId(dreamId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Sonho não encontrado."));
    }

    private void validate(UUID userId, DreamRequest request) {
        LocalDate date = request.targetDate();
        if (date != null && (date.getYear() < 1900 || date.getYear() > 2200)) {
            throw new InvalidRequestException("Data fora do intervalo aceito.");
        }
        if (request.goalId() != null && !goals.existsByIdAndUserId(request.goalId(), userId)) {
            throw new ResourceNotFoundException("Objetivo não encontrado.");
        }
    }

    private DreamResponse respond(UUID userId, Dream dream) {
        return respond(userId, List.of(dream)).getFirst();
    }

    private List<DreamResponse> respond(UUID userId, List<Dream> list) {
        boolean anyLinked = list.stream().map(Dream::getGoalId).anyMatch(Objects::nonNull);
        Map<UUID, Integer> progress = anyLinked ? goalService.progressByGoal(userId) : Map.of();
        return list.stream()
                .map(dream -> DreamResponse.from(
                        dream,
                        dream.progress(dream.getGoalId() == null ? null : progress.get(dream.getGoalId()))))
                .toList();
    }
}
