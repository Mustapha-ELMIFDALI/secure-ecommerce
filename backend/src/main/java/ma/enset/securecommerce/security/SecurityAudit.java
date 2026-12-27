package ma.enset.securecommerce.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Journal des événements de sécurité. On y écrit des identifiants techniques, jamais de mot de passe, de jeton ou d'e-mail. */
@Component
public class SecurityAudit {
    private static final Logger log = LoggerFactory.getLogger("SECURITY_AUDIT");

    public void log(String event, Long userId, String detail) {
        log.info("event={} user={} detail=\"{}\"", event, userId == null ? "-" : userId, clean(detail));
    }

    /** Empêche l'injection de fausses lignes de journal. */
    private static String clean(String value) {
        String oneLine = value.replaceAll("[\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}\"]", "_");
        return oneLine.length() > 200 ? oneLine.substring(0, 200) : oneLine;
    }
}
