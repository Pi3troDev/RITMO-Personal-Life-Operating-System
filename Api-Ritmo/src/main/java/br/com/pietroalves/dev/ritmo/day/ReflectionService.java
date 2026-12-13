package br.com.pietroalves.dev.ritmo.day;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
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

    @Transactional
    public ReflectionResponse save(UUID userId, LocalDate day, ReflectionRequest request) {
        DailyReflection reflection = reflections
                .findById(new DailyReflection.Key(userId, day))
                .orElseGet(() -> new DailyReflection(userId, day));
        reflection.write(request, clock.instant());
        return ReflectionResponse.from(reflections.save(reflection));
    }
}
