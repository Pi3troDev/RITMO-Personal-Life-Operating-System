package br.com.pietroalves.dev.ritmo.dream.controller;

import br.com.pietroalves.dev.ritmo.dream.dto.DreamRequest;
import br.com.pietroalves.dev.ritmo.dream.dto.DreamResponse;
import br.com.pietroalves.dev.ritmo.dream.service.DreamImageService;
import br.com.pietroalves.dev.ritmo.dream.service.DreamService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** O Mural dos Sonhos. */
@RestController
@RequestMapping("/api/v1/dreams")
@Tag(name = "Sonhos", description = "O mural do usuário; só ele vê os sonhos e as fotos")
public class DreamController {

    private final DreamService service;
    private final DreamImageService uploads;

    public DreamController(DreamService service, DreamImageService uploads) {
        this.service = service;
        this.uploads = uploads;
    }

    @GetMapping
    @Operation(summary = "Lista os sonhos na ordem de criação")
    public List<DreamResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um sonho")
    public DreamResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody DreamRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita um sonho ou o marca como realizado")
    public DreamResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody DreamRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga o sonho e a foto")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }

    @GetMapping("/today")
    @Operation(summary = "O sonho do dia; 204 se não houver nenhum por realizar")
    public ResponseEntity<DreamResponse> today(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.today(user.id(), date)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping(path = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Envia a foto do sonho (JPG ou PNG, até 8 MB)")
    public DreamResponse saveImage(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @RequestPart("file") MultipartFile file) {
        return uploads.upload(user.id(), id, file);
    }

    @GetMapping("/{id}/image")
    @Operation(summary = "Baixa a foto do sonho (JPEG)")
    public ResponseEntity<byte[]> image(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        byte[] jpeg = service.image(user.id(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.noCache().cachePrivate())
                .body(jpeg);
    }

    @DeleteMapping("/{id}/image")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove a foto do sonho")
    public void deleteImage(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.deleteImage(user.id(), id);
    }
}
