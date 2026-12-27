package ma.enset.securecommerce.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.firewall.RequestRejectedException;
import org.springframework.security.web.firewall.RequestRejectedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.util.Set;

/** Réponses 401 et 403 au même format JSON que les autres erreurs, sans dire pourquoi le jeton a été refusé. */
@Component
public class SecurityErrorHandler implements AuthenticationEntryPoint, AccessDeniedHandler, RequestRejectedHandler {
    private static final Set<String> METHODS = Set.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");

    private final JsonMapper json;
    private final SecurityAudit audit;

    public SecurityErrorHandler(JsonMapper json, SecurityAudit audit) {
        this.json = json;
        this.audit = audit;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException e) throws IOException {
        audit.log("UNAUTHENTICATED", null, request.getMethod() + " " + request.getRequestURI() + " ip=" + request.getRemoteAddr());
        response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
        String detail = request.getRequestURI().equals("/api/auth/login")
                ? "E-mail ou mot de passe incorrect."
                : "Authentification requise.";
        write(response, HttpStatus.UNAUTHORIZED, detail);
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException e) throws IOException {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        Long userId = authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user ? user.id() : null;
        audit.log("ACCESS_DENIED", userId, request.getMethod() + " " + request.getRequestURI() + " ip=" + request.getRemoteAddr());
        write(response, HttpStatus.FORBIDDEN, "Vous n'avez pas les droits nécessaires.");
    }

    /** URL ou méthode refusée par le pare-feu HTTP de Spring Security, avant toute règle d'accès. */
    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, RequestRejectedException e) throws IOException {
        audit.log("REQUEST_REJECTED", null, "ip=" + request.getRemoteAddr());
        SecurityHeaders.writeTo(response);   // le refus arrive avant le filtre qui ajoute les en-têtes
        if (METHODS.contains(request.getMethod())) {
            write(response, HttpStatus.BAD_REQUEST, "La requête est invalide.");
        } else {
            response.setHeader(HttpHeaders.ALLOW, String.join(", ", METHODS));
            write(response, HttpStatus.METHOD_NOT_ALLOWED, "Méthode HTTP non autorisée.");
        }
    }

    private void write(HttpServletResponse response, HttpStatus status, String detail) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        json.writeValue(response.getOutputStream(), ProblemDetail.forStatusAndDetail(status, detail));
    }
}
