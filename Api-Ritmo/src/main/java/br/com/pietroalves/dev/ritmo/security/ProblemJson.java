package br.com.pietroalves.dev.ritmo.security;

/** Monta o JSON de erro (RFC 9457) para respostas geradas antes de chegar aos controllers. */
final class ProblemJson {

    private ProblemJson() {}

    /** Os textos são constantes do código (sem dados do usuário), então não precisam de escape. */
    static String of(int status, String title, String detail) {
        return "{\"type\":\"about:blank\",\"title\":\"" + title + "\",\"status\":" + status
                + ",\"detail\":\"" + detail + "\"}";
    }
}
