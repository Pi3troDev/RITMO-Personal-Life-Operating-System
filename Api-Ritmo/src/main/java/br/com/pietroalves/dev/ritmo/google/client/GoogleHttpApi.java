package br.com.pietroalves.dev.ritmo.google.client;

import br.com.pietroalves.dev.ritmo.google.config.GoogleProperties;
import br.com.pietroalves.dev.ritmo.google.dto.GoogleEvent;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleApiException;
import br.com.pietroalves.dev.ritmo.google.exception.GoogleAuthorizationRevokedException;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.nimbusds.jwt.JWTParser;
import java.net.http.HttpClient;
import java.text.ParseException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Fala HTTP de verdade com o Google (OAuth e Calendar API). Tem tempo-limite curto para um Google lento
 * nunca travar a agenda, e nunca escreve tokens ou códigos em log.
 */
public class GoogleHttpApi implements GoogleApi {

    private static final Logger LOG = LoggerFactory.getLogger(GoogleHttpApi.class);
    private static final int PAGE_SIZE = 250;
    private static final int MAX_PAGES = 5;
    private static final int MAX_TEXT = 200;
    private static final String UNTITLED = "(sem título)";

    /** Endereços do Google. Ficam num objeto para o teste apontar para um servidor local de mentira. */
    public record Endpoints(String token, String revoke, String events) {

        public static Endpoints google() {
            return new Endpoints(
                    "https://oauth2.googleapis.com/token",
                    "https://oauth2.googleapis.com/revoke",
                    "https://www.googleapis.com/calendar/v3/calendars/primary/events");
        }
    }

    private final GoogleProperties properties;
    private final Endpoints endpoints;
    private final RestClient http;

    public GoogleHttpApi(GoogleProperties properties, Endpoints endpoints) {
        this.properties = properties;
        this.endpoints = endpoints;
        JdkClientHttpRequestFactory factory =
                new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(6));
        this.http = RestClient.builder().requestFactory(factory).build();
    }

    @Override
    public GoogleTokens exchangeCode(String code, String codeVerifier) {
        MultiValueMap<String, String> form = clientForm();
        form.add("grant_type", "authorization_code");
        form.add("code", code);
        form.add("code_verifier", codeVerifier);
        form.add("redirect_uri", properties.redirectUri());
        TokenResponse response = postToken(form);
        return new GoogleTokens(
                response.accessToken(), response.refreshToken(), response.expiresIn(), emailFrom(response.idToken()));
    }

    @Override
    public GoogleAccessToken refreshAccessToken(String refreshToken) {
        MultiValueMap<String, String> form = clientForm();
        form.add("grant_type", "refresh_token");
        form.add("refresh_token", refreshToken);
        TokenResponse response = postToken(form);
        return new GoogleAccessToken(response.accessToken(), response.expiresIn());
    }

    @Override
    public List<GoogleEvent> listEvents(String accessToken, Instant from, Instant to, ZoneId zone) {
        List<GoogleEvent> events = new ArrayList<>();
        String pageToken = null;
        for (int page = 0; page < MAX_PAGES; page++) {
            CalendarPage result = fetchPage(accessToken, from, to, pageToken);
            if (result.items() != null) {
                result.items().stream().map(item -> toEvent(item, zone)).flatMap(Optional::stream)
                        .forEach(events::add);
            }
            pageToken = result.nextPageToken();
            if (pageToken == null) {
                break;
            }
        }
        return events;
    }

    @Override
    public void revoke(String token) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("token", token);
        try {
            http.post().uri(endpoints.revoke()).contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form)
                    .retrieve().toBodilessEntity();
        } catch (RuntimeException e) {
            LOG.warn("Não foi possível revogar o token no Google: {}", e.getClass().getSimpleName());
        }
    }

    private MultiValueMap<String, String> clientForm() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", properties.clientId());
        form.add("client_secret", properties.clientSecret());
        return form;
    }

    private TokenResponse postToken(MultiValueMap<String, String> form) {
        try {
            TokenResponse body = http.post().uri(endpoints.token()).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form).retrieve().body(TokenResponse.class);
            if (body == null || body.accessToken() == null) {
                throw new GoogleApiException("Resposta do Google sem token de acesso.");
            }
            return body;
        } catch (RestClientResponseException e) {
            // 400 com invalid_grant = o usuário revogou o acesso (ou o código/refresh não vale mais).
            if (e.getStatusCode().value() == 400 && e.getResponseBodyAsString().contains("invalid_grant")) {
                throw new GoogleAuthorizationRevokedException();
            }
            throw new GoogleApiException("O Google recusou a requisição (HTTP " + e.getStatusCode().value() + ").");
        } catch (GoogleApiException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new GoogleApiException("Falha de comunicação com o Google.", e);
        }
    }

    private CalendarPage fetchPage(String accessToken, Instant from, Instant to, String pageToken) {
        UriComponentsBuilder uri = UriComponentsBuilder.fromUriString(endpoints.events())
                .queryParam("timeMin", from.toString())
                .queryParam("timeMax", to.toString())
                .queryParam("singleEvents", "true")
                .queryParam("orderBy", "startTime")
                .queryParam("maxResults", PAGE_SIZE)
                // Minimização de dados: pedimos só estes campos (sem convidados, descrição, links…).
                .queryParam("fields", "items(id,status,summary,location,start,end),nextPageToken");
        if (pageToken != null) {
            uri.queryParam("pageToken", pageToken);
        }
        try {
            CalendarPage page = http.get().uri(uri.build().encode().toUri())
                    .header("Authorization", "Bearer " + accessToken).retrieve().body(CalendarPage.class);
            return page == null ? new CalendarPage(List.of(), null) : page;
        } catch (RestClientResponseException e) {
            int httpStatus = e.getStatusCode().value();
            throw new GoogleApiException("O Google recusou a leitura da agenda (HTTP " + httpStatus + ").");
        } catch (RuntimeException e) {
            throw new GoogleApiException("Falha de comunicação com o Google.", e);
        }
    }

    private static Optional<GoogleEvent> toEvent(CalendarItem item, ZoneId zone) {
        if (item.id() == null || "cancelled".equals(item.status()) || item.start() == null || item.end() == null) {
            return Optional.empty();
        }
        try {
            Instant start = instantOf(item.start(), zone);
            Instant end = instantOf(item.end(), zone);
            if (start == null || end == null || !end.isAfter(start)) {
                return Optional.empty();
            }
            return Optional.of(new GoogleEvent(
                    item.id(), limit(item.summary() == null || item.summary().isBlank() ? UNTITLED : item.summary()),
                    start, end, item.start().date() != null, item.location() == null ? null : limit(item.location())));
        } catch (DateTimeParseException malformed) {
            return Optional.empty(); // um evento estranho não derruba a agenda inteira
        }
    }

    /** Dia inteiro vem como {@code date} (meia-noite no fuso do usuário); com hora, como {@code dateTime}. */
    private static Instant instantOf(CalendarTime time, ZoneId zone) {
        if (time.date() != null) {
            return LocalDate.parse(time.date()).atStartOfDay(zone).toInstant();
        }
        return time.dateTime() == null ? null : OffsetDateTime.parse(time.dateTime()).toInstant();
    }

    private static String limit(String text) {
        return text.length() <= MAX_TEXT ? text : text.substring(0, MAX_TEXT);
    }

    /**
     * Lê o e-mail do id_token. Aqui NÃO conferimos a assinatura de propósito: o token veio direto do
     * Google, por TLS, na resposta à nossa troca de código (o próprio padrão OpenID Connect permite isso).
     * O e-mail só serve para exibir "conectado como…"; nenhuma decisão de segurança depende dele.
     */
    private static String emailFrom(String idToken) {
        if (idToken == null) {
            return null;
        }
        try {
            String email = JWTParser.parse(idToken).getJWTClaimsSet().getStringClaim("email");
            return email == null ? null : limit(email);
        } catch (ParseException | RuntimeException e) {
            return null;
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record TokenResponse(
            @JsonProperty("access_token") String accessToken,
            @JsonProperty("refresh_token") String refreshToken,
            @JsonProperty("expires_in") long expiresIn,
            @JsonProperty("id_token") String idToken) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CalendarPage(List<CalendarItem> items, String nextPageToken) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CalendarItem(
            String id, String status, String summary, String location, CalendarTime start, CalendarTime end) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CalendarTime(String date, String dateTime) {}
}
