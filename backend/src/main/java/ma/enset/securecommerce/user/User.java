package ma.enset.securecommerce.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    @Column(updatable = false)
    private String email;
    private String passwordHash;
    @Enumerated(EnumType.STRING)
    @Column(updatable = false)
    private Role role;
    /** Incrémenté à la déconnexion et au changement de mot de passe : invalide tous les JWT déjà émis. */
    private int tokenVersion;
    @Column(updatable = false)
    private Instant createdAt = Instant.now();

    protected User() {
    }

    public User(String name, String email, String passwordHash, Role role) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    public void rename(String newName) {
        this.name = newName;
    }

    public void changePasswordHash(String newHash) {
        this.passwordHash = newHash;
        revokeTokens();
    }

    public void revokeTokens() {
        this.tokenVersion++;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public int getTokenVersion() { return tokenVersion; }
    public Instant getCreatedAt() { return createdAt; }
}
