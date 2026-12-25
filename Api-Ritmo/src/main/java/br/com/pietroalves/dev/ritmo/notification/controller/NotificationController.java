package br.com.pietroalves.dev.ritmo.notification.controller;

import br.com.pietroalves.dev.ritmo.notification.dto.MarkRequest;
import br.com.pietroalves.dev.ritmo.notification.dto.NotificationsResponse;
import br.com.pietroalves.dev.ritmo.notification.dto.PreferencesRequest;
import br.com.pietroalves.dev.ritmo.notification.dto.PreferencesResponse;
import br.com.pietroalves.dev.ritmo.notification.service.NotificationPreferenceService;
import br.com.pietroalves.dev.ritmo.notification.service.NotificationService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** A central de avisos e as preferências. */
@RestController
@RequestMapping("/api/v1/notifications")
@Tag(name = "Notificações", description = "Avisos calculados a partir dos dados do próprio usuário")
public class NotificationController {

    private final NotificationService service;
    private final NotificationPreferenceService preferences;

    public NotificationController(NotificationService service, NotificationPreferenceService preferences) {
        this.service = service;
        this.preferences = preferences;
    }

    @GetMapping
    @Operation(summary = "Os avisos de agora, sem os dispensados")
    public NotificationsResponse list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PutMapping("/state")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Marca um aviso como lido ou dispensado")
    public void mark(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody MarkRequest request) {
        service.mark(user.id(), request.key(), request.state());
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Marca como lidos todos os avisos mostrados")
    public void readAll(@AuthenticationPrincipal AuthenticatedUser user) {
        service.readAll(user.id());
    }

    @GetMapping("/preferences")
    @Operation(summary = "Os tipos de aviso ligados e o horário dos lembretes do dia")
    public PreferencesResponse preferences(@AuthenticationPrincipal AuthenticatedUser user) {
        return preferences.get(user.id());
    }

    @PutMapping("/preferences")
    @Operation(summary = "Substitui as preferências de aviso")
    public PreferencesResponse replacePreferences(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody PreferencesRequest request) {
        return preferences.replace(user.id(), request);
    }
}
