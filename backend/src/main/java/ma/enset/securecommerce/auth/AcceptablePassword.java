package ma.enset.securecommerce.auth;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Refuse les mots de passe trop courants (ASVS 6.2.4) et ceux qui dépassent les 72 octets
 * pris en compte par BCrypt (sinon la fin serait ignorée, ASVS 6.2.8).
 */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = AcceptablePassword.Validator.class)
public @interface AcceptablePassword {
    String message() default "est trop courant ou trop long, choisissez une autre phrase de passe";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<AcceptablePassword, String> {
        private static final int BCRYPT_MAX_BYTES = 72;
        private static final Set<String> COMMON = loadCommonPasswords();

        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            return value == null
                    || (value.getBytes(StandardCharsets.UTF_8).length <= BCRYPT_MAX_BYTES
                    && !COMMON.contains(value.toLowerCase(Locale.ROOT)));
        }

        private static Set<String> loadCommonPasswords() {
            try (InputStream in = AcceptablePassword.class.getResourceAsStream("/common-passwords.txt")) {
                return new String(in.readAllBytes(), StandardCharsets.UTF_8).lines().collect(Collectors.toUnmodifiableSet());
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
    }
}
