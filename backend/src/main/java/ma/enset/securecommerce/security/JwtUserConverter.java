package ma.enset.securecommerce.security;

import ma.enset.securecommerce.user.User;
import ma.enset.securecommerce.user.UserRepository;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Appelé après la vérification de la signature, des dates, de l'émetteur et de l'audience.
 * Le compte est relu en base : compte supprimé, déconnexion ou changement de rôle ont un effet immédiat.
 */
@Component
public class JwtUserConverter implements Converter<Jwt, AbstractAuthenticationToken> {
    private final UserRepository users;

    public JwtUserConverter(UserRepository users) {
        this.users = users;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        User user = users.findById(parseId(jwt.getSubject())).orElseThrow(JwtUserConverter::invalid);
        if (!(jwt.getClaim(JwtService.VERSION_CLAIM) instanceof Number version) || version.intValue() != user.getTokenVersion()) {
            throw invalid();
        }
        var principal = new AuthenticatedUser(user.getId(), user.getEmail(), user.getRole());
        return UsernamePasswordAuthenticationToken.authenticated(principal, null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole())));
    }

    private static Long parseId(String subject) {
        try {
            return Long.valueOf(subject);
        } catch (NumberFormatException e) {
            throw invalid();
        }
    }

    private static InvalidBearerTokenException invalid() {
        return new InvalidBearerTokenException("Jeton révoqué ou compte inexistant");
    }
}
