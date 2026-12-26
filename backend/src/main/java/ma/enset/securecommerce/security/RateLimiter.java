package ma.enset.securecommerce.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import ma.enset.securecommerce.common.TooManyRequestsException;
import ma.enset.securecommerce.config.RateLimitProperties;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicInteger;

/**
 * Compteurs en mémoire sur une fenêtre fixe. La clé compte + IP évite qu'un attaquant bloque
 * un compte depuis une autre adresse ; la clé IP freine les essais sur de nombreux comptes.
 */
@Component
public class RateLimiter {
    private final RateLimitProperties limits;
    private final SecurityAudit audit;
    private final Cache<String, AtomicInteger> counters;

    public RateLimiter(RateLimitProperties limits, SecurityAudit audit) {
        this.limits = limits;
        this.audit = audit;
        this.counters = Caffeine.newBuilder().expireAfterWrite(limits.window()).maximumSize(100_000).build();
    }

    public void checkLogin(String email, String ip) {
        consume(accountKey(email, ip), limits.loginPerAccount(), "login-compte", ip);
        consume(ipKey(ip), limits.loginPerIp(), "login-ip", ip);
    }

    /** Une connexion réussie efface les échecs du compte et rend l'essai pris sur le quota de l'IP. */
    public void loginSucceeded(String email, String ip) {
        counters.invalidate(accountKey(email, ip));
        AtomicInteger perIp = counters.getIfPresent(ipKey(ip));
        if (perIp != null) {
            perIp.decrementAndGet();
        }
    }

    public void checkRegistration(String ip) {
        consume("register|" + ip, limits.registerPerIp(), "inscription-ip", ip);
    }

    public void checkPasswordChange(Long userId) {
        consume("password|" + userId, limits.loginPerAccount(), "changement-mot-de-passe", "-");
    }

    private void consume(String key, int max, String rule, String ip) {
        if (counters.get(key, k -> new AtomicInteger()).incrementAndGet() > max) {
            audit.log("RATE_LIMITED", null, "regle=" + rule + " ip=" + ip);
            throw new TooManyRequestsException(limits.window().toSeconds());
        }
    }

    private static String accountKey(String email, String ip) {
        return "login|" + ip + "|" + email;
    }

    private static String ipKey(String ip) {
        return "login-ip|" + ip;
    }
}
