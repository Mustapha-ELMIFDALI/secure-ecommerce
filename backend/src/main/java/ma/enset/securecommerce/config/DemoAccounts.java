package ma.enset.securecommerce.config;

import ma.enset.securecommerce.user.Role;
import ma.enset.securecommerce.user.User;
import ma.enset.securecommerce.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Trois comptes fictifs pour la démonstration et l'audit. Désactivé par défaut ;
 * les mots de passe viennent du fichier .env local généré par scripts/init-env.mjs.
 */
@Component
@ConditionalOnProperty("app.demo.enabled")
public class DemoAccounts implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoAccounts.class);

    @ConfigurationProperties("app.demo")
    public record DemoProperties(boolean enabled, String adminPassword, String alicePassword, String bobPassword) {
        @Override
        public String toString() {
            return "DemoProperties[masqué]";
        }
    }

    private final DemoProperties demo;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public DemoAccounts(DemoProperties demo, UserRepository users, PasswordEncoder passwordEncoder) {
        this.demo = demo;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        create("Administrateur Démo", "admin@example.com", demo.adminPassword(), Role.ADMIN);
        create("Alice Démo", "alice@example.com", demo.alicePassword(), Role.USER);
        create("Bob Démo", "bob@example.com", demo.bobPassword(), Role.USER);
    }

    private void create(String name, String email, String password, Role role) {
        if (password == null || password.length() < 10) {
            throw new IllegalStateException("Mot de passe de démonstration absent ou trop court pour " + email
                    + ". Lancez : node scripts/init-env.mjs");
        }
        if (!users.existsByEmail(email)) {
            users.save(new User(name, email, passwordEncoder.encode(password), role));
            log.info("Compte de démonstration créé : {}", email);
        }
    }
}
