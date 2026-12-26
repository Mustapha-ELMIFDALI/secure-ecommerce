package ma.enset.securecommerce.user;

import ma.enset.securecommerce.common.ConflictException;
import ma.enset.securecommerce.common.NotFoundException;
import ma.enset.securecommerce.security.RateLimiter;
import ma.enset.securecommerce.security.SecurityAudit;
import ma.enset.securecommerce.user.UserDtos.ChangePasswordRequest;
import ma.enset.securecommerce.user.UserDtos.UpdateProfileRequest;
import ma.enset.securecommerce.user.UserDtos.UserResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiter rateLimiter;
    private final SecurityAudit audit;

    public UserService(UserRepository users, PasswordEncoder passwordEncoder, RateLimiter rateLimiter, SecurityAudit audit) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public UserResponse profile(Long userId) {
        return UserResponse.of(find(userId));
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = find(userId);
        user.rename(request.name().strip());
        return UserResponse.of(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        rateLimiter.checkPasswordChange(userId);
        User user = find(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            audit.log("PASSWORD_CHANGE_REFUSED", userId, "mot de passe actuel incorrect");
            throw new ConflictException("Le mot de passe actuel est incorrect.");
        }
        user.changePasswordHash(passwordEncoder.encode(request.newPassword()));
        audit.log("PASSWORD_CHANGED", userId, "jetons révoqués");
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> new NotFoundException("Compte introuvable."));
    }
}
