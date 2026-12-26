package ma.enset.securecommerce.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

@ConfigurationProperties("app.jwt")
public record JwtProperties(String secret, String issuer, String audience, Duration ttl) {
    /** L'application refuse de démarrer avec une clé trop faible pour HS256 (256 bits). */
    public JwtProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT_SECRET doit contenir au moins 32 octets. Lancez : node scripts/init-env.mjs");
        }
    }

    @Override
    public String toString() {
        return "JwtProperties[secret=masqué]";
    }
}
