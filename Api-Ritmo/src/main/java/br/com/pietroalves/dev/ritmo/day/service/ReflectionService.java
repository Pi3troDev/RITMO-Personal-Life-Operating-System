package br.com.pietroalves.dev.ritmo.day.service;

import br.com.pietroalves.dev.ritmo.day.dto.ReflectionRequest;
import br.com.pietroalves.dev.ritmo.day.dto.ReflectionResponse;
import br.com.pietroalves.dev.ritmo.day.model.DailyReflection;
import br.com.pietroalves.dev.ritmo.day.model.Mood;
import br.com.pietroalves.dev.ritmo.day.repository.DailyReflectionRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A reflexão e o humor de cada dia. A chave inclui o usuário, então não há como ler a de outro. */
@Service
public class ReflectionService {

    private final DailyReflectionRepository reflections;
    private final Clock clock;

    public ReflectionService(DailyReflectionRepository reflections, Clock clock) {
        this.reflections = reflections;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Optional<ReflectionResponse> find(UUID userId, LocalDate day) {
        return reflections.findById(new DailyReflection.Key(userId, day)).map(ReflectionResponse::from);
    }

    /** O humor de cada dia do período que tiver um registrado. */
    @Transactional(readOnly = true)
    public Map<LocalDate, Mood> moods(UUID userId, LocalDate from, LocalDate to) {
        return reflections.findByUserIdAndDayBetween(userId, from, to).stream()
                .filter(r -> r.getMood() != null)
                .collect(Collectors.toMap(DailyReflection::getDay, DailyReflection::getMood));
    }

    @Transactional
    public ReflectionResponse save(UUID userId, LocalDate day, ReflectionRequest request) {
        DailyReflection reflection = reflections
                .findById(new DailyReflection.Key(userId, day))
                .orElseGet(() -> new DailyReflection(userId, day));
        reflection.write(request, clock.instant());
        return ReflectionResponse.from(reflections.save(reflection));
    }
}
