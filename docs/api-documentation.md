# Documentation de l'API

Contrat complet : [openapi.json](openapi.json), enregistré depuis l'application démarrée. Version interactive : http://localhost:8480/swagger-ui/index.html (seulement si `SWAGGER_ENABLED=true`).

## 1. Principes

- Adresse de base : `http://localhost:8480`. Échanges en JSON, encodage UTF-8.
- Le contrat compte 21 opérations. Toutes demandent un JWT, sauf celles marquées « Publique ».
- Le jeton s'envoie dans l'en-tête `Authorization: Bearer <jeton>`. Il dure 30 minutes et devient invalide à la déconnexion ou au changement de mot de passe.
- Un champ JSON inconnu est refusé avec une erreur 400. Un client ne peut donc pas envoyer un `role`, un `price` ou un `total`.
- Une ressource qui appartient à un autre utilisateur répond 404, comme une ressource inexistante.

## 2. Opérations

### Authentification

| Méthode et chemin | Rôle de l'opération | Accès | Réponses documentées |
|---|---|---|---|
| `POST /api/auth/login` | Se connecter | Publique | 200, 400, 401, 429 |
| `POST /api/auth/logout` | Se déconnecter | Connecté | 204, 401 |
| `POST /api/auth/register` | Créer un compte USER | Publique | 201, 400, 401, 409, 429 |

### Profil

| Méthode et chemin | Rôle de l'opération | Accès | Réponses documentées |
|---|---|---|---|
| `GET /api/users/me` | Consulter son profil | Connecté | 200, 401 |
| `PUT /api/users/me` | Modifier son nom | Connecté | 200, 400, 401 |
| `PUT /api/users/me/password` | Changer son mot de passe | Connecté | 204, 400, 401, 409, 429 |

### Produits

| Méthode et chemin | Rôle de l'opération | Accès | Réponses documentées |
|---|---|---|---|
| `GET /api/products` | Lister et rechercher les produits | Publique | 200, 400, 401 |
| `POST /api/products` | Ajouter un produit | ADMIN | 201, 400, 401, 403 |
| `GET /api/products/{id}` | Consulter un produit | Publique | 200, 400, 401, 404 |
| `PUT /api/products/{id}` | Modifier un produit | ADMIN | 200, 400, 401, 403, 404 |
| `DELETE /api/products/{id}` | Supprimer un produit | ADMIN | 204, 400, 401, 403, 404 |

### Panier

| Méthode et chemin | Rôle de l'opération | Accès | Réponses documentées |
|---|---|---|---|
| `GET /api/cart` | Consulter son panier | Connecté | 200, 401 |
| `POST /api/cart/items` | Ajouter un produit au panier | Connecté | 201, 400, 401, 404, 409 |
| `PUT /api/cart/items/{id}` | Modifier une quantité | Propriétaire | 200, 400, 401, 404, 409 |
| `DELETE /api/cart/items/{id}` | Retirer un article | Propriétaire | 204, 400, 401, 404 |

### Commandes

| Méthode et chemin | Rôle de l'opération | Accès | Réponses documentées |
|---|---|---|---|
| `GET /api/orders` | Lister ses commandes | Connecté | 200, 401 |
| `POST /api/orders` | Commander le contenu de son panier | Connecté | 201, 400, 401, 409 |
| `GET /api/orders/{id}` | Consulter une commande | Propriétaire ou ADMIN | 200, 400, 401, 404 |

### Administration

| Méthode et chemin | Rôle de l'opération | Accès | Réponses documentées |
|---|---|---|---|
| `GET /api/admin/orders` | Lister toutes les commandes | ADMIN | 200, 400, 401, 403 |
| `PATCH /api/admin/orders/{id}/status` | Changer le statut d'une commande | ADMIN | 200, 400, 401, 403, 404, 409 |
| `GET /api/admin/users` | Lister les utilisateurs | ADMIN | 200, 400, 401, 403 |

Le code 401 figure aussi sur les opérations publiques : un jeton invalide envoyé sans nécessité est refusé.

## 3. Paramètres de recherche

`GET /api/products`

| Paramètre | Valeurs | Défaut |
|---|---|---|
| `search` | 80 caractères au maximum : lettres, chiffres, espace, `.`, `,`, `'`, `-` | vide |
| `category` | `AUTHENTIFICATION`, `CONFIDENTIALITE`, `STOCKAGE`, `PROTECTION` | toutes |
| `sort` | `NOUVEAUTES`, `PRIX_CROISSANT`, `PRIX_DECROISSANT`, `NOM`, `MEILLEURES_VENTES` | `NOUVEAUTES` |
| `page` | 0 à 10 000 | 0 |
| `size` | 1 à 50 | 12 |

Les listes d'administration acceptent `page` et `size` (20 par défaut, 50 au maximum).

## 4. Règles de validation des corps de requête

| Champ | Règle |
|---|---|
| `email` | Format d'adresse, 254 caractères au maximum, unique |
| `password`, `newPassword` | 10 à 64 caractères, 72 octets au maximum, absent de la liste des mots de passe courants |
| `name`, `recipientName`, `city` | 2 à 80 caractères, sans chevron ni caractère de contrôle |
| `address` | 5 à 200 caractères, mêmes interdictions |
| `quantity` | Entier de 1 à 20 |
| `price` | 0,01 à 99 999,99, deux décimales |
| `stock` | Entier de 0 à 100 000 |
| `imageUrl` | Facultatif, de la forme `/images/<nom>.webp` (aussi `.svg`, `.png`, `.jpg`) |

## 5. Statuts d'une commande

`PAYEE_DEMO` peut devenir `EXPEDIEE` ou `ANNULEE`. `EXPEDIEE` peut devenir `LIVREE`. Toute autre transition répond 409. Le paiement est simulé.

## 6. Erreurs

Toutes les erreurs suivent le format `application/problem+json` (RFC 9457).

| Code | Sens |
|---|---|
| 400 | Requête mal formée, valeur interdite ou champ inconnu. `errors` donne le champ en cause quand il est connu |
| 401 | Jeton absent, invalide, expiré ou révoqué ; mauvais identifiants |
| 403 | Compte connecté sans le rôle ADMIN |
| 404 | Ressource inexistante, ou appartenant à un autre |
| 409 | Conflit : stock insuffisant, panier vide, e-mail déjà utilisé, transition impossible |
| 429 | Trop de tentatives. L'en-tête `Retry-After` donne l'attente en secondes |

## 7. Exemples réels

Réponses obtenues le 26 décembre 2026 sur l'application locale, avec le compte fictif de Bob. Le jeton est masqué.

**Connexion** : `POST /api/auth/login`, réponse 200

```json
{
  "accessToken": "<jeton masqué>",
  "tokenType": "Bearer",
  "expiresInSeconds": 1800,
  "user": { "id": 3, "name": "Bob Démo", "email": "bob@example.com", "role": "USER", "createdAt": "2026-12-26T15:15:06.418969Z" }
}
```

**Recherche** : `GET /api/products?search=webcam&size=1`, réponse 200

```json
{
  "content": [
    {
      "id": 4,
      "name": "Cache webcam coulissant (lot de 3)",
      "description": "Trois caches fins à coller devant la caméra. L'ordinateur se ferme normalement.",
      "category": "CONFIDENTIALITE",
      "price": 59.0,
      "stock": 112,
      "imageUrl": "/images/cache-webcam.webp"
    }
  ],
  "page": 0, "size": 1, "totalElements": 1, "totalPages": 1
}
```

**Ajout au panier** : `POST /api/cart/items` avec `{"productId": 4, "quantity": 2}`, réponse 201

```json
{
  "id": 19, "productId": 4, "productName": "Cache webcam coulissant (lot de 3)", "imageUrl": "/images/cache-webcam.webp",
  "unitPrice": 59.0, "availableStock": 112, "quantity": 2, "lineTotal": 118.0
}
```

**Total ajouté par le client** : `POST /api/orders` avec `"total": 1` en plus de l'adresse, réponse 400

```json
{ "detail": "La requête est invalide.", "status": 400, "title": "Bad Request" }
```

**Route d'administration avec un compte USER** : `GET /api/admin/users`, réponse 403

```json
{ "detail": "Vous n'avez pas les droits nécessaires.", "status": 403, "title": "Forbidden" }
```

**Commande sans jeton** : `GET /api/orders`, réponse 401

```json
{ "detail": "Authentification requise.", "status": 401, "title": "Unauthorized" }
```
