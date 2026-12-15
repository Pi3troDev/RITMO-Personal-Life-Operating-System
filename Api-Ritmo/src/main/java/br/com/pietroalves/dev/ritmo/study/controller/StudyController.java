package br.com.pietroalves.dev.ritmo.study.controller;

import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.study.dto.StudySessionRequest;
import br.com.pietroalves.dev.ritmo.study.dto.StudySessionResponse;
import br.com.pietroalves.dev.ritmo.study.dto.StudySummaryResponse;
import br.com.pietroalves.dev.ritmo.study.dto.TopicRequest;
import br.com.pietroalves.dev.ritmo.study.dto.TopicResponse;
import br.com.pietroalves.dev.ritmo.study.dto.TrackRequest;
import br.com.pietroalves.dev.ritmo.study.dto.TrackResponse;
import br.com.pietroalves.dev.ritmo.study.service.StudySessionService;
import br.com.pietroalves.dev.ritmo.study.service.StudySummaryService;
import br.com.pietroalves.dev.ritmo.study.service.StudyTopicService;
import br.com.pietroalves.dev.ritmo.study.service.StudyTrackService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Estudos: trilhas, tópicos, sessões e o resumo. */
@RestController
@RequestMapping("/api/v1/studies")
@Tag(name = "Estudos", description = "O que se estudou e o que vem pela frente")
public class StudyController {

    private final StudyTrackService tracks;
    private final StudyTopicService topics;
    private final StudySessionService sessions;
    private final StudySummaryService summaries;

    public StudyController(
            StudyTrackService tracks,
            StudyTopicService topics,
            StudySessionService sessions,
            StudySummaryService summaries) {
        this.tracks = tracks;
        this.topics = topics;
        this.sessions = sessions;
        this.summaries = summaries;
    }

    @GetMapping("/tracks")
    @Operation(summary = "Lista as trilhas com tempo e andamento (sem data = semana atual)")
    public List<TrackResponse> tracks(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return tracks.list(user.id(), date);
    }

    @PostMapping("/tracks")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria uma trilha")
    public TrackResponse createTrack(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody TrackRequest request) {
        return tracks.create(user.id(), request);
    }

    @PutMapping("/tracks/{id}")
    @Operation(summary = "Edita, pausa ou conclui uma trilha")
    public TrackResponse updateTrack(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody TrackRequest request) {
        return tracks.update(user.id(), id, request);
    }

    @DeleteMapping("/tracks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Exclui a trilha e os tópicos; as sessões ficam")
    public void deleteTrack(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        tracks.delete(user.id(), id);
    }

    @GetMapping("/topics")
    @Operation(summary = "Lista os tópicos, de todas as trilhas ou de uma")
    public List<TopicResponse> topics(
            @AuthenticationPrincipal AuthenticatedUser user, @RequestParam(required = false) UUID trackId) {
        return topics.list(user.id(), trackId);
    }

    @PostMapping("/tracks/{trackId}/topics")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Acrescenta um tópico à trilha")
    public TopicResponse createTopic(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID trackId,
            @Valid @RequestBody TopicRequest request) {
        return topics.create(user.id(), trackId, request);
    }

    @PutMapping("/topics/{id}")
    @Operation(summary = "Edita, reagenda ou conclui um tópico")
    public TopicResponse updateTopic(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody TopicRequest request) {
        return topics.update(user.id(), id, request);
    }

    @DeleteMapping("/topics/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Exclui o tópico; as sessões ficam")
    public void deleteTopic(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        topics.delete(user.id(), id);
    }

    @GetMapping("/sessions")
    @Operation(summary = "Sessões de um período (de 1 a 400 dias), mais recentes primeiro")
    public List<StudySessionResponse> sessions(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return sessions.list(user.id(), from, to);
    }

    @PostMapping("/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra o que foi estudado")
    public StudySessionResponse createSession(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody StudySessionRequest request) {
        return sessions.create(user.id(), request);
    }

    @PutMapping("/sessions/{id}")
    @Operation(summary = "Corrige uma sessão")
    public StudySessionResponse updateSession(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody StudySessionRequest request) {
        return sessions.update(user.id(), id, request);
    }

    @DeleteMapping("/sessions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga uma sessão")
    public void deleteSession(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        sessions.delete(user.id(), id);
    }

    @GetMapping("/summary")
    @Operation(summary = "Resumo do dia, da semana e sequência (sem data = hoje)")
    public StudySummaryResponse summary(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return summaries.summary(user.id(), date);
    }
}
