# Modélisation des menaces STRIDE

Périmètre : navigateur, frontend, API, base de données, tels que décrits dans [architecture.md](architecture.md). Les codes `SC-xx` renvoient au [plan de tests](security-test-plan.md) et `JUnit` à `SecurityIntegrationTest`.

## 1. Menaces

| Id | STRIDE | Composant ou flux | Actif menacé | Scénario concret | Impact | Mitigation | Test |
|---|---|---|---|---|---|---|---|
| M01 | Spoofing | `POST /api/auth/login` | Comptes | Essais répétés de mots de passe sur le compte d'Alice | Prise de contrôle du compte | 5 essais par compte et par IP sur 15 min, 50 par IP, comptés avant la vérification ; mots de passe courants refusés | SC-05, JUnit |
| M02 | Spoofing | JWT | Identité | Jeton modifié, signé avec une autre clé ou sans signature | Usurpation, y compris ADMIN | HS256 imposé, clé de 256 bits minimum, contrôle de la signature, des dates, de l'émetteur et de l'audience | SC-04, JUnit |
| M03 | Spoofing | Session | Jeton | Jeton volé utilisé après la déconnexion de la victime | Accès prolongé | Durée de 30 min, révocation côté serveur par `token_version` | SC-04, JUnit |
| M04 | Tampering | `POST /api/orders`, panier | Prix, total | Ajout de `total` ou `unitPrice` dans le JSON | Perte financière | Prix lu en base, champ inconnu refusé | SC-08, JUnit |
| M05 | Tampering | Stock | Intégrité du stock | Deux commandes simultanées sur les dernières unités | Survente | Verrou en base et première lecture sous verrou, contrainte `stock >= 0` | JUnit |
| M06 | Tampering | Recherche de produits | Base de données | Texte de recherche contenant de la syntaxe SQL | Lecture ou modification de la base | Requête paramétrée, liste blanche de caractères | SC-06, ZAP, Semgrep |
| M07 | Tampering | Fiche produit, nom affiché | Navigateur des clients | Balise HTML enregistrée puis affichée | Vol de session | Chevrons refusés, échappement par React, CSP | SC-06, ZAP |
| M08 | Repudiation | Actions d'administration | Traçabilité | Un ADMIN nie avoir supprimé un produit | Pas de responsable identifiable | Journal `SECURITY_AUDIT` avec l'identifiant du compte, protégé contre l'injection de lignes | Lecture du journal |
| M09 | Information Disclosure | `GET /api/orders/{id}` | Adresse, commandes | Bob change l'identifiant pour lire la commande d'Alice | Fuite de données personnelles | Recherche par identifiant **et** propriétaire, réponse 404 | SC-01, JUnit |
| M10 | Information Disclosure | Erreurs, Actuator | Détails internes | Requête mal formée pour obtenir une trace, lecture de `/actuator/env` | Aide à une attaque plus ciblée | Gestion centralisée des erreurs, seul `health` est exposé | SC-07, Schemathesis |
| M11 | Information Disclosure | CORS | Réponses de l'API | Un autre site lit les réponses depuis le navigateur | Fuite de données | Une seule origine autorisée, pas de cookies | SC-07, JUnit |
| M12 | Information Disclosure | `GET /api/admin/users` | Empreintes de mots de passe | La réponse renvoie toute l'entité `User` | Cassage hors ligne | DTO sans champ sensible | SC-03, JUnit |
| M13 | Denial of Service | Inscription, connexion | Processeur | Inscriptions en masse, BCrypt étant coûteux | API lente | 20 inscriptions par IP sur 15 min, longueurs bornées | Lecture du code |
| M14 | Denial of Service | Requêtes mal formées | Journaux, disque | Envoi répété de requêtes provoquant une erreur 500 et une trace | Journaux saturés | Réponse 400 sans trace | SC-07, Schemathesis |
| M15 | Elevation of Privilege | `/api/admin/**`, catalogue | Administration | Un USER appelle directement une route ADMIN | Contrôle du catalogue et des commandes | Règle par URL et `@PreAuthorize`, refus par défaut | SC-03, JUnit |
| M16 | Elevation of Privilege | `POST /api/auth/register`, profil | Rôle | Ajout de `"role": "ADMIN"` à l'inscription | Compte administrateur | Champ absent du DTO et refusé, colonne non modifiable | SC-03, JUnit |

## 2. Échelle utilisée

- **Vraisemblance** : 1 faible (accès ou compétences rares), 2 moyenne (compte USER et outils courants), 3 forte (sans compte, immédiat).
- **Impact** : 1 limité, 2 important pour un utilisateur ou une commande, 3 grave pour toute l'application.
- **Score** = vraisemblance × impact. Priorité **haute** de 6 à 9, **moyenne** de 3 à 4, **basse** de 1 à 2.

L'évaluation est faite **sans** les mitigations, pour décider de l'ordre de traitement. La dernière colonne estime le risque restant.

| Menace | Vraisemblance | Impact | Score | Priorité | Risque restant |
|---|:-:|:-:|:-:|---|---|
| M02 Jeton falsifié | 3 | 3 | 9 | Haute | Faible |
| M06 Injection SQL | 3 | 3 | 9 | Haute | Faible |
| M16 Rôle choisi à l'inscription | 3 | 3 | 9 | Haute | Faible |
| M01 Force brute | 3 | 2 | 6 | Haute | Moyen : compteurs en mémoire, une seule instance |
| M09 IDOR / BOLA | 3 | 2 | 6 | Haute | Faible |
| M15 Route ADMIN | 2 | 3 | 6 | Haute | Faible |
| M04 Prix falsifié | 2 | 3 | 6 | Haute | Faible |
| M07 XSS stocké | 2 | 3 | 6 | Haute | Faible |
| M12 Empreintes exposées | 2 | 3 | 6 | Haute | Faible |
| M03 Jeton volé | 2 | 2 | 4 | Moyenne | Moyen : lisible par un script injecté |
| M05 Survente | 2 | 2 | 4 | Moyenne | Faible |
| M11 CORS | 2 | 2 | 4 | Moyenne | Faible |
| M13 Inscriptions en masse | 2 | 2 | 4 | Moyenne | Moyen : pas de limite globale |
| M10 Détails internes | 3 | 1 | 3 | Moyenne | Faible |
| M14 Journaux saturés | 3 | 1 | 3 | Moyenne | Faible |
| M08 Répudiation | 1 | 2 | 2 | Basse | Moyen : journal non centralisé ni signé |

## 3. Scénarios prioritaires retenus pour l'audit

1. SC-01 IDOR / BOLA sur les commandes (M09)
2. SC-02 Escalade horizontale sur le panier (M09)
3. SC-03 Escalade verticale et choix du rôle (M12, M15, M16)
4. SC-04 Authentification et JWT (M02, M03)
5. SC-05 Tentatives répétées (M01)
6. SC-06 Injection et validation (M06, M07)
7. SC-07 CORS et configuration (M10, M11, M14)
8. SC-08 Manipulation métier (M04)
