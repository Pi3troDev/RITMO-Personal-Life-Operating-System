package br.com.pietroalves.dev.ritmo.crypto;

import java.net.URI;
import java.util.Locale;
import java.util.Set;

/** Regra dos endereços de retorno dos fluxos OAuth: {@code https}, ou {@code http} só em localhost. */
public final class SafeUrls {

    private static final Set<String> LOCAL_HOSTS = Set.of("localhost", "127.0.0.1", "[::1]");

    private SafeUrls() {}

    /** Evita que um código ou token trafegue em {@code http} aberto. */
    public static void require(String value, String property) {
        URI uri = URI.create(value);
        boolean https = "https".equalsIgnoreCase(uri.getScheme());
        boolean localHttp = "http".equalsIgnoreCase(uri.getScheme())
                && uri.getHost() != null
                && LOCAL_HOSTS.contains(uri.getHost().toLowerCase(Locale.ROOT));
        if (!https && !localHttp) {
            throw new IllegalArgumentException(property + " deve ser https (ou http em localhost).");
        }
    }
}
