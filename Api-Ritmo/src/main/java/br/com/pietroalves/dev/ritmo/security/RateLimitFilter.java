package br.com.pietroalves.dev.ritmo.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Freia força bruta e abuso nas rotas públicas de autenticação: responde 429 quando um mesmo IP
 * tenta demais a mesma rota.
 *
 * <p>Usamos {@code getRemoteAddr()}. Atrás de um proxy/balanceador, configure
 * {@code server.forward-headers-strategy=native} para o IP real chegar aqui; nunca confiamos
 * em {@code X-Forwarded-For} por conta própria, porque o cliente poderia forjá-lo.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> LIMITED_PATHS =
            Set.of("/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/refresh");

    private static final String PUBLIC_PREFIX = "/api/v1/public/";

    private final RateLimiter rateLimiter;

    public RateLimitFilter(RateLimiter rateLimiter) {
        this.rateLimiter = rateLimiter;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (request.getRequestURI().startsWith(PUBLIC_PREFIX)) {
            return false;
        }
        return !HttpMethod.POST.matches(request.getMethod()) || !LIMITED_PATHS.contains(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        // Uma chave só para todas as páginas públicas: tentar adivinhar endereços não ganha cota nova.
        String path = request.getRequestURI().startsWith(PUBLIC_PREFIX) ? PUBLIC_PREFIX : request.getRequestURI();
        String key = request.getRemoteAddr() + "|" + path;
        if (rateLimiter.tryAcquire(key)) {
            chain.doFilter(request, response);
            return;
        }
        response.setStatus(429);
        response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(rateLimiter.retryAfterSeconds()));
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        String body = ProblemJson.of(429, "Muitas tentativas", "Aguarde um pouco antes de tentar de novo.");
        response.getWriter().write(body);
    }
}
