# Secure E-Commerce

Boutique de démonstration et audit de sécurité. Projet de module n° 1, *Sécurité des applications*, ENSET Mohammedia, Université Hassan II de Casablanca.

Groupe : Mustapha Elmifdali, Oussama Felouach, Ayoub Elhouani.

> Application fictive. Aucun paiement réel, aucune donnée réelle. Les tests offensifs ne doivent viser que votre propre instance locale.

## Lancer l'application

Prérequis : Docker Desktop et Node.js 20 ou plus.

```bash
node scripts/init-env.mjs        # crée .env avec des secrets aléatoires
docker compose up --build        # premier lancement : plusieurs minutes
```

| Adresse | Contenu |
|---|---|
| http://localhost:5173 | Boutique |
| http://localhost:8480/swagger-ui/index.html | Documentation interactive de l'API |
| http://localhost:8480/v3/api-docs | Contrat OpenAPI |

Comptes fictifs : `admin@example.com`, `alice@example.com`, `bob@example.com`. Leurs mots de passe sont dans votre fichier `.env` (`DEMO_*_PASSWORD`).

Si le port 8480 est pris, changez `API_PORT` dans `.env` puis relancez avec `--build`. Pour tout arrêter : `docker compose down` (ajoutez `-v` pour effacer aussi la base).

## Développer

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db   # PostgreSQL sur localhost:5439
```

Voir [backend/README.md](backend/README.md) et [frontend/README.md](frontend/README.md).

## Tester

```bash
cd backend && ./mvnw test                 # 20 tests d'intégration, base PostgreSQL jetable
python tests/ui/parcours.py               # 31 contrôles de l'interface dans Chrome
python tests/security/scenarios.py        # 57 contrôles offensifs
```

Semgrep, Schemathesis, ZAP et Burp : voir le [plan de tests](docs/security-test-plan.md). Les parcours créent des comptes et des commandes fictifs. Pour retrouver une base neuve : `docker compose down -v`, puis `docker compose up`.

## Vérifications

Les vérifications par script se lancent sur une instance jetable : `scripts/audit-env.sh up verif 8483`, puis `scripts/audit-env.sh down verif`. « Avant correction » désigne le commit `e3d2115`.

### Vérification VULN-01 : survente du stock

- Ajouté : `tests/security/survente.py`. Dix clients commandent le même produit au même instant, par le réseau. Trois cas (1, 6 et 10 unités en stock), dix séries par cas. Résultats dans `reports/results/survente/`.
- Retiré : rien.
- Test : `python tests/security/survente.py http://127.0.0.1:8483`. Version actuelle : 30 séries conformes sur 30, aucune survente, stock final toujours exact. Avant correction : 30 surventes sur 30, jusqu'à 40 unités vendues pour 10 en stock.

### Vérification VULN-02 : requêtes mal formées

- Ajouté : `tests/security/requetes_malformees.py`. 90 requêtes, dont 5 témoins valides, écrites octet par octet : paramètre sans nom, encodage invalide, multipart sans délimiteur, JSON tronqué, en-têtes invalides. Résultats dans `reports/results/requetes-malformees/`.
- Retiré : rien.
- Test : `python tests/security/requetes_malformees.py http://127.0.0.1:8483`. Version actuelle : 90 réponses conformes sur 90, aucune erreur 500, aucun détail technique divulgué. Avant correction : 78 sur 90, avec 12 erreurs 500.

### Vérification VULN-04 : en-têtes de sécurité

- Ajouté : `tests/security/entetes.py`. 23 réponses contrôlées, erreurs comprises : 15 de l'API et 8 du frontend. Chaque en-tête doit être présent une seule fois, avec la valeur prévue. Résultats dans `reports/results/entetes/`.
- Retiré : rien.
- Test : `python tests/security/entetes.py http://127.0.0.1:8483 http://127.0.0.1:5173`. Version actuelle : 21 réponses conformes sur 23. VULN-04 est bien corrigée : CORP sur l'API, COEP sur le frontend. Avant correction : 0 sur 23. Défaut restant, qui existait déjà : une adresse rejetée avant le traitement normal (`/api//products` par Spring, `%2f` par Tomcat) reçoit une réponse 400 neutre, mais sans aucun en-tête de sécurité. Défaut corrigé ensuite : voir « Correction : en-têtes des requêtes refusées ».

### Audit ZAP : nouvelle exécution

- Ajouté : la passe 4 d'OWASP ZAP 2.17.1, dans `reports/results/zap/passe-4-*`.
- Retiré : rien.
- Test : `tests/security/zap.sh http://127.0.0.1:8481 secure-ecommerce-audit-zap passe-4`. Analyse complète : 120 règles réussies sur l'API et 65 sur le frontend, comme en passe 3. Frontend : aucune alerte de niveau bas ou plus. API : une alerte de niveau bas, absente de la passe 3, une erreur 500 sur `POST /api/cart/items`. Cause lue dans le journal : l'article a disparu du panier pendant que la requête changeait sa quantité (`ObjectOptimisticLockingFailureException`). Une réponse 409 était attendue. Défaut corrigé ensuite : voir « Correction : conflit dans le panier ».

### GitHub Actions : lint et build du frontend

- Ajouté : `.github/workflows/frontend.yml`. À chaque push : `npm ci`, `npm run lint`, puis `npm run build` avec Node.js 24. Droits en lecture seule, aucun secret, actions fixées par empreinte.
- Retiré : rien.
- Test : les trois commandes lancées sur une copie neuve du dépôt. Installation réussie, aucune erreur de lint, build réussi. Le résultat de chaque push est dans l'onglet *Actions* du dépôt.

### Vérification VULN-03 : caractères Unicode invisibles

- Ajouté : `tests/security/unicode_invisible.py`. Les 65 caractères de contrôle Unicode, placés au début, au milieu et à la fin de 7 champs de texte, soit 1 365 requêtes. 28 textes légitimes (accents, arabe, japonais, émoji) servent de témoins. Résultats dans `reports/results/unicode/`.
- Retiré : rien.
- Test : `python tests/security/unicode_invisible.py http://127.0.0.1:8483`. Version actuelle : 1 365 refus sur 1 365 et 28 témoins acceptés sur 28. Avant correction : 693 refus sur 1 365, les 32 caractères de U+0080 à U+009F passaient partout. Limite mesurée : 24 autres caractères invisibles, comme l'espace de largeur nulle (U+200B) ou l'inversion du sens d'écriture (U+202E), sont acceptés dans les 7 champs (168 sur 168). La règle testée ici ne vise que les caractères de contrôle. Limite levée ensuite : voir « Correction : caractères invisibles ».

### Audit Semgrep : nouvelle exécution

- Ajouté : la passe 4 de Semgrep 1.189.0, dans `reports/results/semgrep/passe-4-*`.
- Retiré : rien.
- Test : `tests/security/semgrep.sh passe-4`. Aucun résultat : 152 règles sur 56 fichiers du backend, 107 règles sur 36 fichiers du frontend, 56 règles sur 7 fichiers d'infrastructure. Même couverture qu'en passe 3, aucune erreur d'analyse.

### Test de la limite d'inscription

- Ajouté : `tests/security/inscriptions.py`. 40 inscriptions au même instant depuis une seule adresse IP, pour une limite de 20 comptes en 15 minutes. `scripts/audit-env.sh` accepte maintenant une limite d'inscription choisie. Résultats dans `reports/results/inscriptions/`.
- Retiré : rien.
- Test : `RATE_LIMIT_REGISTER_IP=20 scripts/audit-env.sh up limite 8485`, puis `python tests/security/inscriptions.py http://127.0.0.1:8485`, sur une instance neuve. 9 contrôles conformes sur 9 : 20 comptes créés, 20 refus 429 avec `Retry-After: 900`. Une adresse IP falsifiée (`X-Forwarded-For`) ne contourne pas la limite et une demande refusée ne crée aucun compte. Non testé : la réouverture des inscriptions après 15 minutes.

### Audit manuel avec Burp Suite

- Ajouté : ce compte rendu de l'audit manuel du 27 décembre 2026, fait avec Burp Suite Community 2026.11.3 et le compte USER de Bob. Les 12 captures, jetons masqués, sont dans `docs/evidence/burp/`.
- Retiré : rien.
- Test : cinq requêtes modifiées à la main, selon la [procédure](docs/security-test-plan.md#5-procédure-burp-suite-community). Cinq refus sur cinq : commande d'Alice demandée par Bob (404), route ADMIN appelée par un USER (403), signature du jeton modifiée (401), quantité `-1` (400), total imposé (400). Témoin : Bob lit sa propre commande (200). Aucun nouveau défaut trouvé.

### Correction : conflit dans le panier

- Ajouté : une réponse 409 quand deux requêtes modifient la même ligne au même instant, dans `GlobalExceptionHandler`. Un test d'intégration où la collision est certaine, et `tests/security/panier.py`. Résultats dans `reports/results/panier/`.
- Retiré : l'erreur 500 trouvée par la passe 4 de ZAP.
- Test : `python tests/security/panier.py http://127.0.0.1:8483`. 1 200 séries où un article est retiré du panier pendant une autre requête. Avant correction : 711 erreurs 500. Après correction : aucune erreur 500, 617 conflits signalés par 409. `./mvnw test` : 19 tests réussis sur 19.

### Correction : en-têtes des requêtes refusées

- Ajouté : les en-têtes de sécurité sur les requêtes refusées par le pare-feu HTTP de Spring (`SecurityErrorHandler`) et par Tomcat (`TomcatErrorConfig`). Une 24e réponse dans `tests/security/entetes.py`. Résultats dans `reports/results/entetes/`.
- Retiré : la page d'erreur HTML de Tomcat, remplacée par le format JSON commun.
- Test : `python tests/security/entetes.py http://127.0.0.1:8483 http://127.0.0.1:5173`. Avant correction : 21 réponses conformes sur 24. Après correction : 24 sur 24. `./mvnw test` : 19 tests réussis sur 19.

### Correction : caractères invisibles

- Ajouté : le refus de 34 autres caractères invisibles dans les 7 champs de texte : largeur nulle, sens d'écriture, séparateurs de ligne (`Patterns.TEXT`). Le contrat OpenAPI est à jour. Un test d'intégration et 238 requêtes dans `tests/security/unicode_invisible.py`. Résultats dans `reports/results/unicode/`.
- Retiré : les émojis composés, comme une famille, car ils contiennent le caractère invisible U+200D. Les émojis simples restent acceptés.
- Test : `python tests/security/unicode_invisible.py http://127.0.0.1:8483`. Avant correction : 0 refus sur 238. Après correction : 238 sur 238. Les 1 365 caractères de contrôle restent refusés et les 28 textes légitimes acceptés. `./mvnw test` : 20 tests réussis sur 20.

## Livrables

| Document | Fichier |
|---|---|
| Rapport technique | `reports/rapport_technique_secure_ecommerce_FR.docx` et `.pdf`, source `reports/rapport_technique_FR.md` |
| Rapport d'audit | `reports/rapport_audit_secure_ecommerce_FR.docx` et `.pdf`, source `reports/rapport_audit_FR.md` |
| Présentation | `presentation/presentation_secure_ecommerce_FR.pptx` |
| Architecture, STRIDE, plan de tests | [architecture](docs/architecture.md), [STRIDE](docs/threat-model-stride.md), [plan de tests](docs/security-test-plan.md) |
| API | [documentation](docs/api-documentation.md), [contrat OpenAPI](docs/openapi.json) |
| Matrice ASVS | [28 exigences](docs/asvs-matrix.md) |
| Résultats bruts des outils | `reports/results/` |
| Captures de l'audit manuel Burp Suite | `docs/evidence/burp/` |

## Organisation

| Dossier | Contenu |
|---|---|
| `backend/` | API Spring Boot, migrations, tests d'intégration |
| `frontend/` | Interface React |
| `docs/` | Architecture, STRIDE, plan de tests, API, matrice ASVS, captures et diagrammes |
| `tests/` | Scripts de test rejouables (scénarios, Semgrep, Schemathesis, ZAP, interface) |
| `reports/` | Rapports et résultats bruts des outils |
| `presentation/` | Support de soutenance |

## Secrets

`.env` est ignoré par Git et ne doit jamais être publié. `.env.example` ne contient aucun secret. Avant de publier le dépôt, vérifiez avec `git status --ignored` que `.env` est bien ignoré.
