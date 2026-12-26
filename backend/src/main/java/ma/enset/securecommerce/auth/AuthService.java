package ma.enset.securecommerce.auth;

import ma.enset.securecommerce.auth.AuthDtos.LoginRequest;
import ma.enset.securecommerce.auth.AuthDtos.RegisterRequest;
import ma.enset.securecommerce.auth.AuthDtos.TokenResponse;
import ma.enset.securecommerce.common.ConflictException;
import ma.enset.securecommerce.common.NotFoundException;
import ma.enset.securecommerce.security.JwtService;
import ma.enset.securecommerce.security.RateLimiter;
import ma.enset.securecommerce.security.SecurityAudit;
import ma.enset.securecommerce.user.Role;
import ma.enset.securecommerce.user.User;
import ma.enset.securecommerce.user.UserDtos.UserResponse;
import ma.enset.securecommerce.user.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RateLimiter rateLimiter;
    private final SecurityAudit audit;
    /** Empreinte sans propriétaire : un e-mail inconnu coûte le même temps de calcul qu'un e-mail connu. */
    private final String decoyHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService,
                       RateLimiter rateLimiter, SecurityAudit audit) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.rateLimiter = rateLimiter;
        this.audit = audit;
        this.decoyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public UserResponse register(RegisterRequest request, String ip) {
        rateLimiter.checkRegistration(ip);
        String email = normalize(request.email());
        if (users.existsByEmail(email)) {
            throw new ConflictException("Un compte existe déjà avec cette adresse.");
        }
        User user = users.save(new User(request.name().strip(), email, passwordEncoder.encode(request.password()), Role.USER));
        audit.log("ACCOUNT_CREATED", user.getId(), "ip=" + ip);
        return UserResponse.of(user);
    }

    public TokenResponse login(LoginRequest request, String ip) {
        String email = normalize(request.email());
        rateLimiter.checkLogin(email, ip);   // compté AVANT la vérification : résiste aux requêtes simultanées

        User user = users.findByEmail(email).orElse(null);
        boolean valid = passwordEncoder.matches(request.password(), user == null ? decoyHash : user.getPasswordHash());
        if (user == null || !valid) {
            audit.log("LOGIN_FAILED", user == null ? null : user.getId(), "ip=" + ip);
            throw new BadCredentialsException("E-mail ou mot de passe incorrect.");
        }
        rateLimiter.loginSucceeded(email, ip);
        audit.log("LOGIN_SUCCEEDED", user.getId(), "ip=" + ip);
        return new TokenResponse(jwtService.issue(user), "Bearer", jwtService.ttlSeconds(), UserResponse.of(user));
    }

    @Transactional
    public void logout(Long userId) {
        users.findById(userId).orElseThrow(() -> new NotFoundException("Compte introuvable.")).revokeTokens();
        audit.log("LOGOUT", userId, "jetons révoqués");
    }

    private static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
