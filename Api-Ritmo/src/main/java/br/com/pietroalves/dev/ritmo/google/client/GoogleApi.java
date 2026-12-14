package br.com.pietroalves.dev.ritmo.google.client;

import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleAuthorizationRevokedException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

/**
 * Tudo o que o RITMO precisa pedir ao Google. É uma interface de propósito (princípio da inversão de
 * dependência): as regras do sistema falam com ela, e só {@link GoogleHttpApi} sabe de HTTP. Nos testes
 * entra um Google falso, sem internet e sem credenciais.
 */
public interface GoogleApi {

    /**
     * Troca o código recebido na volta do Google pelos tokens.
     *
     * @param code         código de uso único entregue pelo Google
     * @param codeVerifier segredo PKCE correspondente ao desafio enviado no início
     */
    GoogleTokens exchangeCode(String code, String codeVerifier);

    /**
     * Pede um token de acesso novo.
     *
     * @throws GoogleAuthorizationRevokedException se o usuário revogou o acesso (ou o refresh expirou)
     */
    GoogleAccessToken refreshAccessToken(String refreshToken);

    /**
     * Eventos do calendário principal em um período (séries já expandidas em ocorrências).
     *
     * @param zone fuso usado para situar eventos de "dia inteiro"
     */
    List<GoogleEvent> listEvents(String accessToken, Instant from, Instant to, ZoneId zone);

    /** Avisa o Google para invalidar um token (melhor esforço). */
    void revoke(String token);

    /**
     * Resultado da troca do código.
     *
     * @param refreshToken longa duração; é o que guardamos (cifrado)
     * @param email        e-mail da conta Google (só para exibir)
     */
    record GoogleTokens(String accessToken, String refreshToken, long expiresInSeconds, String email) {

        @Override
        public String toString() {
            return "GoogleTokens[***]"; // nunca vaza token em log
        }
    }

    /** Token de acesso de curta duração. */
    record GoogleAccessToken(String value, long expiresInSeconds) {

        @Override
        public String toString() {
            return "GoogleAccessToken[***]";
        }
    }
}
