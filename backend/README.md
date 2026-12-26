# Backend

API REST : Java 21, Spring Boot 4.2, Spring Security, JWT, JPA, Flyway, PostgreSQL.

```bash
./mvnw test              # tests d'intégration, Docker requis
./mvnw spring-boot:run   # demande DB_PASSWORD et JWT_SECRET dans l'environnement
```

| Paquet | Rôle |
|---|---|
| `auth`, `user` | Inscription, connexion, déconnexion, profil |
| `product`, `cart`, `order`, `admin` | Fonctions métier |
| `security` | Jetons, limitation des tentatives, journal de sécurité, réponses 401 et 403 |
| `config` | Chaîne de sécurité, CORS, JSON strict, OpenAPI, comptes de démonstration |
| `common` | Gestion centralisée des erreurs, listes blanches de validation |

| Variable | Rôle | Défaut |
|---|---|---|
| `DB_URL`, `DB_USERNAME` | Connexion à PostgreSQL | `localhost:5439`, `shop` |
| `DB_PASSWORD` | Mot de passe de la base | obligatoire |
| `JWT_SECRET` | Clé HS256, 32 octets au minimum | obligatoire |
| `JWT_TTL` | Durée d'un jeton | `30m` |
| `CORS_ALLOWED_ORIGINS` | Origines exactes, sans `*` | `http://localhost:5173` |
| `SWAGGER_ENABLED` | Expose Swagger UI et le contrat | `false` |
| `DEMO_ACCOUNTS_ENABLED` | Crée les trois comptes fictifs | `false` |
