package br.com.pietroalves.dev.ritmo.github.model;

import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * {@code dono/nome} de um repositório, extraído do link cadastrado no projeto.
 *
 * <p>Segurança: só aceitamos {@code https://github.com/...} e cada parte é validada. As chamadas à API são
 * montadas a partir dessas partes, nunca da URL inteira, então um link maldoso não faz o servidor chamar
 * outro endereço (SSRF) nem outra rota da API do GitHub.
 */
public record RepositoryRef(String owner, String name) {

    private static final Pattern GITHUB_URL = Pattern.compile(
            "https://(?:www\\.)?github\\.com/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))/([A-Za-z0-9._-]{1,100}?)"
                    + "(?:\\.git)?(?:[/?#]\\S*)?",
            Pattern.CASE_INSENSITIVE);

    public static Optional<RepositoryRef> parse(String url) {
        if (url == null) {
            return Optional.empty();
        }
        Matcher matcher = GITHUB_URL.matcher(url.strip());
        if (!matcher.matches()) {
            return Optional.empty();
        }
        String name = matcher.group(2);
        if (".".equals(name) || "..".equals(name)) {
            return Optional.empty();
        }
        return Optional.of(new RepositoryRef(matcher.group(1), name));
    }

    String fullName() {
        return owner + "/" + name;
    }
}
