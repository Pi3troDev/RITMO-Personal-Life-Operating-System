package br.com.pietroalves.dev.ritmo.shortcut.controller;

import br.com.pietroalves.dev.ritmo.common.LogoImage;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import br.com.pietroalves.dev.ritmo.shortcut.dto.ShortcutRequest;
import br.com.pietroalves.dev.ritmo.shortcut.dto.ShortcutResponse;
import br.com.pietroalves.dev.ritmo.shortcut.service.ShortcutService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Atalhos do Meu Dia. */
@RestController
@RequestMapping("/api/v1/shortcuts")
@Tag(name = "Atalhos", description = "Links do usuário no Meu Dia")
public class ShortcutController {

    private final ShortcutService service;

    public ShortcutController(ShortcutService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os atalhos")
    public List<ShortcutResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um atalho")
    public ShortcutResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody ShortcutRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita um atalho")
    public ShortcutResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody ShortcutRequest request) {
        return service.update(user.id(), id, request);
    }

    @PutMapping(path = "/{id}/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Envia o logo do atalho (PNG, JPG ou WebP, até 1 MB)")
    public ShortcutResponse saveLogo(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @RequestPart("file") MultipartFile file)
            throws IOException {
        return service.saveLogo(user.id(), id, file.getBytes());
    }

    @GetMapping("/{id}/logo")
    @Operation(summary = "Baixa o logo do atalho")
    public ResponseEntity<byte[]> logo(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        LogoImage image = service.logo(user.id(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.contentType()))
                .cacheControl(CacheControl.noCache().cachePrivate())
                .body(image.data());
    }

    @DeleteMapping("/{id}/logo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove o logo do atalho")
    public void deleteLogo(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.deleteLogo(user.id(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um atalho")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }
}
