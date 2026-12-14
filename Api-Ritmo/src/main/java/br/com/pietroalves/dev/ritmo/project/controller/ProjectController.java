package br.com.pietroalves.dev.ritmo.project.controller;

import br.com.pietroalves.dev.ritmo.common.LogoImage;
import br.com.pietroalves.dev.ritmo.project.dto.CreateProjectRequest;
import br.com.pietroalves.dev.ritmo.project.dto.ProjectResponse;
import br.com.pietroalves.dev.ritmo.project.dto.UpdateProjectRequest;
import br.com.pietroalves.dev.ritmo.project.service.ProjectService;
import br.com.pietroalves.dev.ritmo.security.AuthenticatedUser;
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

/** Projetos do usuário logado, com o logo. */
@RestController
@RequestMapping("/api/v1/projects")
@Tag(name = "Projetos", description = "Projetos, seus links e logos")
public class ProjectController {

    private final ProjectService service;

    public ProjectController(ProjectService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os projetos, com o progresso de cada um")
    public List<ProjectResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.list(user.id());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Busca um projeto")
    public ProjectResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return service.get(user.id(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um projeto")
    public ProjectResponse create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody CreateProjectRequest request) {
        return service.create(user.id(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita um projeto")
    public ProjectResponse update(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateProjectRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga um projeto (as tarefas ficam, sem o vínculo)")
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.delete(user.id(), id);
    }

    @PutMapping(path = "/{id}/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Envia o logo (PNG, JPG ou WebP, até 1 MB)")
    public ProjectResponse saveLogo(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @RequestPart("file") MultipartFile file)
            throws IOException {
        return service.saveLogo(user.id(), id, file.getBytes());
    }

    @GetMapping("/{id}/logo")
    @Operation(summary = "Baixa o logo")
    public ResponseEntity<byte[]> logo(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        LogoImage image = service.logo(user.id(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.contentType()))
                .cacheControl(CacheControl.noCache().cachePrivate())
                .body(image.data());
    }

    @DeleteMapping("/{id}/logo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove o logo")
    public void deleteLogo(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        service.deleteLogo(user.id(), id);
    }
}
