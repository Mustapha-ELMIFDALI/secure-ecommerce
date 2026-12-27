# Plan de tests de sécurité

## 1. Règles

- Cible unique : l'application du groupe, sur la machine locale (`localhost`, `127.0.0.1` ou réseau Docker du projet). Les scripts refusent une autre adresse ou visent directement les conteneurs.
- Comptes et données fictifs. Les mots de passe sont générés dans `.env`, ignoré par Git.
- Les outils travaillent sur des instances jetables du même code (`scripts/audit-env.sh`), pour ne pas abîmer les données de démonstration.
- Un résultat d'outil n'est une vulnérabilité qu'après vérification manuelle.
- Références : OWASP Top 10:2025, OWASP API Security Top 10 (2023), OWASP Web Security Testing Guide.

## 2. Comptes de test

| Compte | Rôle | Usage |
|---|---|---|
| `admin@example.com` | ADMIN | Témoins positifs, analyse ZAP |
| `alice@example.com`, `bob@example.com` | USER | Démonstration, Burp, Schemathesis |
| `usera…`, `userb…` | USER | Créés à chaque exécution de `scenarios.py` |

## 3. Scénarios

Chaque scénario comprend des témoins positifs : un refus ne prouve rien si l'accès légitime échoue aussi.

| Id | Objectif | Préconditions | Comportement attendu | OWASP Top 10:2025 / API 2023 |
|---|---|---|---|---|
| SC-01 | IDOR / BOLA : B lit la commande de A en changeant l'identifiant | A a une commande | 404 | A01 / API1 |
| SC-02 | Escalade horizontale : B modifie ou supprime un article du panier de A | A a un panier | 404, panier de A intact | A01 / API1 |
| SC-03 | Escalade verticale : un USER appelle les routes ADMIN, ou s'inscrit avec un rôle ADMIN | Compte USER | 403, et 400 à l'inscription | A01 / API5, API3 |
| SC-04 | Jeton absent, mal formé, altéré, réutilisé après déconnexion. Expiré, autre clé, sans signature : JUnit | Compte USER | 401 | A07 / API2 |
| SC-05 | Essais répétés de mot de passe | Compte USER | 401 cinq fois, puis 429 | A07 / API2, API4 |
| SC-06 | Entrées inattendues : syntaxe SQL, balise HTML, caractère nul, mot de passe courant | Aucune | 400, aucun détail technique | A05 / – |
| SC-07 | Origine inconnue, Actuator, messages d'erreur, en-têtes, requêtes mal formées | Aucune | Refus, réponse neutre, en-têtes présents | A02, A10 / API8 |
| SC-08 | Prix, total, quantité ou stock falsifiés | Compte USER | 400 ou 409, total calculé par le serveur | A06 / API3 |
| SC-09 | Vérifier l'alerte ZAP 40018 : `AND 1=1` et `OR 1=1` dans l'adresse de livraison | Compte USER, panier vide puis rempli | Même réponse pour les deux valeurs, texte enregistré tel quel | A05 / – |

Le détail de chaque requête, le code obtenu et un extrait de la réponse sont enregistrés dans `reports/results/scenarios/`.

## 4. Commandes

```bash
# Tests d'intégration (Docker requis : une base PostgreSQL jetable est créée)
cd backend && ./mvnw test

# Scénarios de sécurité sur l'application démarrée
python tests/security/scenarios.py

# Parcours de l'interface dans Chrome : visiteur, liens, client, ADMIN, mobile, tablette
pip install playwright
python tests/ui/parcours.py

# Semgrep (SAST)
tests/security/semgrep.sh ma-passe

# Schemathesis (contrat OpenAPI)
pip install schemathesis==4.36.5
scripts/audit-env.sh up schemathesis 8482
tests/api/schemathesis.sh http://127.0.0.1:8482 ma-passe
scripts/audit-env.sh down schemathesis

# OWASP ZAP (DAST) : analyse passive du frontend, active de l'API
scripts/audit-env.sh up zap 8481
tests/security/zap.sh http://127.0.0.1:8481 secure-ecommerce-audit-zap ma-passe
scripts/audit-env.sh down zap
```

Sous Windows, lancer ces scripts dans Git Bash.

**Vérifier qu'un bilan est complet.** Un outil qui n'a pas pu exécuter une partie de ses tests affiche moins de défauts. Avant de conclure :

- Schemathesis : le bilan ne doit contenir ni `errors` ni `Unsupported regex patterns`.
- ZAP : `zap.sh` installe les règles « beta » une seule fois dans une image locale, puis s'arrête avec une erreur si elles n'ont pas été exécutées.
- Semgrep : la ligne `Ran … rules on … files` donne le nombre de fichiers réellement lus.

## 5. Procédure Burp Suite Community

Exécutée le 27 décembre 2026. Les captures sont dans `docs/evidence/burp/`.

1. Démarrer Burp avec un projet temporaire. Dans *Proxy > Proxy settings*, régler l'écoute sur `127.0.0.1:8899` (le port 8080 est souvent occupé).
2. Ouvrir le navigateur intégré de Burp et aller sur `http://localhost:5173`. Se connecter avec le compte de Bob.
3. Dans *Proxy > HTTP history*, repérer `POST /api/auth/login`, `GET /api/orders` et `GET /api/cart`.
4. Activer *Intercept*, ajouter un article au panier, modifier `quantity` dans la requête suspendue, puis la laisser partir.
5. Envoyer `GET /api/orders/{id}` au *Repeater* (Ctrl+R) et remplacer l'identifiant par celui d'une commande d'Alice.
6. Dans le *Repeater*, appeler `GET /api/admin/users` avec le jeton de Bob, puis changer le premier caractère de la signature, juste après le dernier point du jeton. Le dernier caractère ne convient pas : le modifier peut laisser la signature identique.
7. Ajouter `"total": 1` à `POST /api/orders`.
8. Pour chaque essai, noter la requête, le code et la conclusion. Masquer l'en-tête `Authorization` et les mots de passe avant toute capture.
