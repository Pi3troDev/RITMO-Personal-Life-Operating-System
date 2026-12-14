package br.com.pietroalves.dev.ritmo.habit.controller;

import br.com.pietroalves.dev.ritmo.habit.dto.CheckinRequest;
import br.com.pietroalves.dev.ritmo.habit.dto.CheckinResponse;
import br.com.pietroalves.dev.ritmo.habit.dto.HabitRequest;
import br.com.pietroalves.dev.ritmo.habit.dto.HabitResponse;
import br.com.pietroalves.dev.ritmo.habit.service.HabitService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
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

/** Hábitos e seus registros diários. */
@RestController
@RequestMapping("/api/v1/habits")
@Tag(name = "Hábitos", description = "Consistência sem punição")
public class HabitController {

    private final HabitService service;

    public HabitController(HabitService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os hábitos com sequências e taxa")
    public List<HabitResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um hábito")
    public HabitResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody HabitRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita, pausa ou retoma um hábito")
    public HabitResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody HabitRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Exclui o hábito e os registros dele")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }

    @GetMapping("/checkins")
    @Operation(summary = "Registros de um período (de 1 a 400 dias)")
    public List<CheckinResponse> checkins(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.checkins(user.id(), from, to);
    }

    @PutMapping("/{id}/checkins/{date}")
    @Operation(summary = "Marca um dia como feito, em parte ou folga")
    public CheckinResponse mark(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody CheckinRequest request) {
        return service.mark(user.id(), id, date, request);
    }

    @DeleteMapping("/{id}/checkins/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga o registro de um dia")
    public void unmark(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        service.unmark(user.id(), id, date);
    }
}
