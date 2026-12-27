package ma.enset.securecommerce.security;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;

import java.util.Map;

/**
 * En-têtes des réponses écrites hors de la chaîne Spring Security : adresse refusée par le pare-feu HTTP ou par Tomcat.
 * Les autres réponses reçoivent les mêmes valeurs par SecurityConfig.
 */
public final class SecurityHeaders {
    public static final String API_CSP = "default-src 'none'; frame-ancestors 'none'";
    public static final String PERMISSIONS = "camera=(), microphone=(), geolocation=(), payment=()";

    private static final Map<String, String> REJECTION = Map.of(
            "Content-Security-Policy", API_CSP,
            "Permissions-Policy", PERMISSIONS,
            "X-Content-Type-Options", "nosniff",
            "X-Frame-Options", "DENY",
            "Referrer-Policy", "no-referrer",
            "Cross-Origin-Resource-Policy", "same-origin",
            HttpHeaders.CACHE_CONTROL, "no-cache, no-store, max-age=0, must-revalidate");

    private SecurityHeaders() {
    }

    public static void writeTo(HttpServletResponse response) {
        REJECTION.forEach(response::setHeader);
    }
}
