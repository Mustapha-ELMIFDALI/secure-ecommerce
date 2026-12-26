package ma.enset.securecommerce.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties("app.rate-limit")
public record RateLimitProperties(Duration window, int loginPerAccount, int loginPerIp, int registerPerIp) {
}
