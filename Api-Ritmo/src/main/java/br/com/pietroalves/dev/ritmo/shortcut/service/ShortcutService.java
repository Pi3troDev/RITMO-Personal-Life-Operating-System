package br.com.pietroalves.dev.ritmo.shortcut.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.LogoImage;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.shortcut.dto.ShortcutRequest;
import br.com.pietroalves.dev.ritmo.shortcut.dto.ShortcutResponse;
import br.com.pietroalves.dev.ritmo.shortcut.model.Shortcut;
import br.com.pietroalves.dev.ritmo.shortcut.model.ShortcutLogo;
import br.com.pietroalves.dev.ritmo.shortcut.repository.ShortcutLogoRepository;
import br.com.pietroalves.dev.ritmo.shortcut.repository.ShortcutRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Os atalhos de cada usuário. Todo acesso, inclusive ao logo, passa pelo dono. */
@Service
public class ShortcutService {

    /** Atalho é o que se usa sempre; uma lista enorme deixa de ser atalho. */
    public static final int MAX_PER_USER = 24;

    private final ShortcutRepository shortcuts;
    private final ShortcutLogoRepository logos;
    private final Clock clock;

    public ShortcutService(ShortcutRepository shortcuts, ShortcutLogoRepository logos, Clock clock) {
        this.shortcuts = shortcuts;
        this.logos = logos;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ShortcutResponse> list(UUID userId) {
        return shortcuts.findByUserIdOrderByCreatedAtAsc(userId).stream().map(ShortcutResponse::from).toList();
    }

    @Transactional
    public ShortcutResponse create(UUID userId, ShortcutRequest request) {
        if (shortcuts.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " atalhos. Apague um para criar outro.");
        }
        Shortcut shortcut = new Shortcut(
                userId, request.title().strip(), request.url().strip(), request.colorOrDefault());
        return ShortcutResponse.from(shortcuts.save(shortcut));
    }

    @Transactional
    public ShortcutResponse update(UUID userId, UUID shortcutId, ShortcutRequest request) {
        Shortcut shortcut = require(userId, shortcutId);
        shortcut.change(request.title().strip(), request.url().strip(), request.colorOrDefault());
        return ShortcutResponse.from(shortcut);
    }

    @Transactional
    public void delete(UUID userId, UUID shortcutId) {
        shortcuts.delete(require(userId, shortcutId)); // o banco apaga o logo junto
    }

    @Transactional
    public ShortcutResponse saveLogo(UUID userId, UUID shortcutId, byte[] file) {
        Shortcut shortcut = require(userId, shortcutId);
        LogoImage image = LogoImage.of(file);
        ShortcutLogo logo = logos.findById(shortcutId).orElseGet(() -> new ShortcutLogo(shortcutId));
        logo.replace(image);
        logos.save(logo);
        shortcut.logoChanged(clock.instant());
        return ShortcutResponse.from(shortcut);
    }

    @Transactional(readOnly = true)
    public LogoImage logo(UUID userId, UUID shortcutId) {
        require(userId, shortcutId);
        return logos.findById(shortcutId)
                .map(l -> new LogoImage(l.getContentType(), l.getData()))
                .orElseThrow(() -> new ResourceNotFoundException("Este atalho não tem logo."));
    }

    @Transactional
    public void deleteLogo(UUID userId, UUID shortcutId) {
        Shortcut shortcut = require(userId, shortcutId);
        logos.findById(shortcutId).ifPresent(logos::delete);
        shortcut.logoChanged(null);
    }

    private Shortcut require(UUID userId, UUID shortcutId) {
        return shortcuts.findByIdAndUserId(shortcutId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Atalho não encontrado."));
    }
}
