# Architecture de Secure E-Commerce

## 1. Diagramme d'architecture applicative

```mermaid
flowchart TB
    U["Navigateur<br/>visiteur, USER, ADMIN"]
    subgraph D["Docker Compose"]
        F["Frontend, port 5173<br/>nginx sans root + React"]
        subgraph B["API, port 8480"]
            S["Spring Security<br/>CORS, JWT, rôles, en-têtes"] --> C["Contrôleurs REST<br/>DTO + Bean Validation"]
            C --> M["Services métier<br/>propriété, prix, stock"]
            M --> R["Spring Data JPA<br/>requêtes paramétrées"]
        end
        P[("PostgreSQL 17<br/>aucun port publié")]
    end
    U -- "1. pages, scripts, images" --> F
    U -- "2. JSON + Bearer" --> S
    R -- "3. SQL paramétré" --> P
```

Le navigateur appelle l'API directement, depuis une autre origine que celle de la page. C'est ce qui rend la configuration CORS nécessaire et vérifiable.

| Composant | Technologie | Version utilisée |
|---|---|---|
| Backend | Java (Temurin), Spring Boot, Spring Security, Spring Data JPA | 21, 4.2.1 |
| JWT | Spring Security OAuth2 Resource Server (Nimbus), HS256 | fournie par Spring Boot |
| Schéma de base | Flyway | fournie par Spring Boot |
| Base de données | PostgreSQL | 17 |
| Documentation d'API | springdoc-openapi | 3.3.1 |
| Limitation des tentatives | Caffeine, compteurs en mémoire | fournie par Spring Boot |
| Frontend | React, React Router, Vite, icônes Lucide | 19.3, 8.5, 8.4 |
| Exécution | Docker Compose, nginx sans privilège root | 5.5 |

## 2. Choix techniques à savoir expliquer

| Choix | Raison |
|---|---|
| Le JWT ne contient ni rôle ni donnée personnelle | Le compte et le rôle sont relus en base à chaque requête : un changement de rôle ou une suppression agit tout de suite. Coût : une lecture par requête. |
| Champ `ver` dans le JWT, comparé à `users.token_version` | Permet de révoquer tous les jetons d'un compte à la déconnexion ou au changement de mot de passe. |
| Réponse 404, et non 403, pour la ressource d'un autre | Ne révèle pas que la ressource existe. |
| Identifiants numériques simples | La protection vient du contrôle de propriété, pas d'un identifiant difficile à deviner. |
| Rejet des champs JSON inconnus | Un `role`, un `price` ou un `total` ajouté par un client provoque une erreur 400. |
| Pas de protection CSRF | Le jeton est envoyé par le code dans un en-tête, jamais automatiquement par le navigateur. Aucun cookie n'est utilisé. |
| Favoris et produits consultés dans `localStorage` | Données sans enjeu, jamais envoyées à l'API. Elles sont séparées par compte et effaçables depuis la page Paramètres. |
| « Offres spéciales » sans remise affichée | L'API ne connaît qu'un prix. La page met en avant un produit par famille, renouvelé chaque lundi, sans prix barré fictif. |
| Tri `MEILLEURES_VENTES` calculé par l'API | Il compte les quantités des commandes non annulées et ne renvoie aucun chiffre de vente au client. |
| Jeton dans `sessionStorage` | Simple, effacé à la fermeture de l'onglet. Risque résiduel : lisible par un script injecté, d'où la CSP stricte. |

## 3. Modèle de données

```mermaid
classDiagram
    direction LR
    class User {
        Long id
        String name
        String email
        String passwordHash
        Role role
        int tokenVersion
        Instant createdAt
    }
    class Product {
        Long id
        String name
        String description
        ProductCategory category
        BigDecimal price
        int stock
        String imageUrl
        Instant createdAt
    }
    class CartItem {
        Long id
        int quantity
    }
    class Order {
        Long id
        BigDecimal total
        OrderStatus status
        String recipientName
        String address
        String city
        Instant createdAt
    }
    class OrderItem {
        Long id
        String productNameSnapshot
        BigDecimal unitPriceSnapshot
        int quantity
    }
    User "1" --> "*" CartItem : possède
    User "1" --> "*" Order : possède
    Product "1" --> "*" CartItem
    Order "1" *-- "*" OrderItem
```

Contraintes posées aussi en base : e-mail unique, rôle limité à `USER` ou `ADMIN`, prix positif, stock jamais négatif, quantité de 1 à 20, une seule ligne de panier par produit et par utilisateur. Une ligne de commande garde le nom et le prix au moment de l'achat : modifier ou supprimer un produit ne change pas les commandes passées.

**Lien avec le vocabulaire du sujet.** Les « ressources associées à un propriétaire » sont les lignes de panier (création, consultation, modification, suppression) et les commandes (création, consultation).

## 4. Flux de données d'une commande

```mermaid
sequenceDiagram
    participant N as Navigateur
    participant S as Spring Security
    participant A as Service de commande
    participant P as PostgreSQL
    N->>S: POST /api/orders (adresse seulement) + JWT
    S->>S: origine, signature, dates, émetteur, audience
    S->>P: lecture du compte (rôle, version du jeton)
    S->>A: identité vérifiée
    A->>P: lignes du panier de cet utilisateur
    A->>P: SELECT ... FOR UPDATE sur les produits
    A->>A: contrôle du stock, calcul du total avec le prix en base
    A->>P: commande, lignes, stock, panier vidé (une transaction)
    A-->>N: 201 et détail de la commande
```

## 5. Actifs sensibles

| Actif | Besoin principal | Où |
|---|---|---|
| Mots de passe | Confidentialité | `users.password_hash` (BCrypt, coût 12) |
| Clé de signature JWT | Confidentialité | variable `JWT_SECRET`, hors de Git |
| Jetons JWT | Confidentialité | `sessionStorage` du navigateur, en-tête `Authorization` |
| Données personnelles (nom, e-mail, adresse) | Confidentialité | `users`, `orders` |
| Commandes, prix, stock | Intégrité | `orders`, `order_items`, `products` |
| Rôle ADMIN | Intégrité | `users.role` |
| Journal de sécurité | Intégrité, disponibilité | sortie du conteneur backend |

## 6. Surfaces d'attaque

| Surface | Exposition | Protection |
|---|---|---|
| `POST /api/auth/register`, `/login` | Publique | Validation, limitation des tentatives, message unique |
| `GET /api/products`, sa recherche et ses tris | Publique | Liste blanche de caractères, tris énumérés, requête paramétrée, taille de page bornée |
| Panier, commandes, profil | JWT | Contrôle de propriété dans chaque requête SQL |
| `/api/admin/**` et écriture du catalogue | JWT + rôle ADMIN | Règle par URL et `@PreAuthorize` |
| `/actuator/**` | `health` seulement | Tous les autres points sont désactivés |
| Swagger UI, `/v3/api-docs` | Si `SWAGGER_ENABLED=true` | Désactivé par défaut |
| Contenu affiché par React | Navigateur | Échappement par React, CSP sans script externe |
| PostgreSQL | Réseau Docker interne | Aucun port publié |
