# Rapport d'audit de sécurité

**Application :** Secure E-Commerce, version 1.0.0
**Module :** Sécurité des applications, projet n° 1, ENSET Mohammedia, Université Hassan II de Casablanca
**Auteurs :** Mustapha Elmifdali, Oussama Felouach, Ayoub Elhouani
**Date des tests :** 26 et 27 décembre 2026

## 1. Résumé

Nous avons audité notre propre boutique de démonstration, sur notre machine. L'audit a confirmé **quatre défauts réels**. Tous sont corrigés et chaque correction a été vérifiée en rejouant le test qui avait révélé le défaut.

*Tableau 1 : Vulnérabilités confirmées*

| Id | Défaut | Gravité | État |
|---|---|---|---|
| VULN-01 | Deux commandes simultanées vendent plus que le stock | Moyenne | Corrigé, vérifié |
| VULN-02 | Des requêtes mal formées provoquent une erreur 500 | Moyenne | Corrigé, vérifié |
| VULN-03 | Des caractères de contrôle Unicode passent la validation | Basse | Corrigé, vérifié |
| VULN-04 | En-têtes d'isolation entre origines absents | Basse | Corrigé, vérifié |

Les attaques classiques (IDOR, accès administrateur, injection SQL, XSS, CORS, faux jetons) ont toutes échoué dès la première série de tests. Ces protections avaient été prévues par la modélisation STRIDE. L'alerte la plus grave de l'audit, une « injection SQL » signalée par OWASP ZAP, est un **faux positif** démontré en section 5.

L'audit manuel avec Burp Suite Community a rejoué cinq de ces attaques à la main sur la version finale. Toutes ont été refusées (section 4.5).

## 2. Périmètre et règles

- Cible unique : l'application du groupe, sur `127.0.0.1` et dans son réseau Docker. Aucun système tiers n'a été testé.
- Comptes et données fictifs. Les mots de passe et les jetons sont masqués dans les résultats.
- Les outils automatiques ont travaillé sur des instances jetables du même code, créées par `scripts/audit-env.sh`. L'audit manuel avec Burp a utilisé l'instance de démonstration. Seuls les quotas par adresse IP y sont relevés, car tous les outils partagent la même adresse. La limite de 5 essais par compte reste active.
- Un résultat d'outil n'est retenu qu'après vérification.
- Références : OWASP Top 10:2025, OWASP API Security Top 10 (2023), OWASP Web Security Testing Guide.

La gravité suit l'échelle du [modèle STRIDE](../docs/threat-model-stride.md) : vraisemblance (1 à 3) multipliée par l'impact (1 à 3). Haute de 6 à 9, moyenne de 3 à 4, basse de 1 à 2.

## 3. Déroulement

Trois passes ont été faites. La troisième porte sur la version finale.

*Tableau 2 : Résultats des trois passes*

| Outil | Passe 1 | Passe 2 | Passe 3, version finale |
|---|---|---|---|
| Tests d'intégration JUnit | 13 sur 14 | 15 sur 15 | 18 sur 18 |
| Scénarios offensifs | 50 sur 50 | 57 sur 57 | 57 sur 57 |
| Semgrep | 0 résultat | 0 résultat | 0 résultat |
| Schemathesis, échecs uniques (visiteur / USER / ADMIN) | 28 / 25 / 34 | 5 / 4 / 8 | 5 / 3 / 5 |
| OWASP ZAP, alertes de niveau faible ou plus | 4 types | Non exécuté | 0 |
| Burp Suite Community, attaques manuelles refusées | Non exécuté | Non exécuté | 5 sur 5 |

Versions : Semgrep 1.189.0, OWASP ZAP 2.17.1, Schemathesis 4.36.5, Burp Suite Community 2026.11.3. Les résultats bruts sont dans `reports/results/`.

## 4. Résultats par outil

### 4.1 Scénarios offensifs

Le script [`scenarios.py`](../tests/security/scenarios.py) joue neuf scénarios et compare chaque réponse au comportement attendu. Il contient aussi des témoins : une requête légitime doit réussir, sinon un refus ne prouve rien.

*Tableau 3 : Scénarios offensifs et réponses obtenues*

| Scénario | Exemple de requête | Réponse obtenue |
|---|---|---|
| SC-01 IDOR / BOLA | B demande `GET /api/orders/1`, commande de A | 404 « Commande introuvable. » |
| SC-02 Escalade horizontale | B envoie `PUT /api/cart/items/2`, article de A | 404, panier de A intact |
| SC-03 Escalade verticale | Un USER demande `GET /api/admin/users` | 403 |
| SC-04 JWT | Jeton réutilisé après la déconnexion | 401 |
| SC-05 Force brute | Sixième mauvais mot de passe | 429 avec `Retry-After` |
| SC-06 Injection | `search=' OR '1'='1` | 400, aucun détail technique |
| SC-07 Configuration | Requête depuis une origine inconnue | 403 « Invalid CORS request » |
| SC-08 Règles métier | Ajout de `"total": 1` à la commande | 400, total calculé par le serveur |
| SC-09 Contrôle de l'alerte ZAP | Adresse contenant `OR 1=1 --` | Texte enregistré tel quel |

### 4.2 Semgrep (analyse statique)

Dernière passe : 152 règles sur 56 fichiers du backend, 107 règles sur 36 fichiers du frontend, 56 règles sur 7 fichiers d'infrastructure. Aucun résultat.

Ce zéro a une limite : Semgrep cherche des motifs connus. Il n'a pas vu VULN-01, qui est un défaut de logique.

### 4.3 Schemathesis (contrat OpenAPI)

L'outil génère des requêtes valides et invalides à partir du contrat, puis compare les réponses à ce contrat. La dernière passe a envoyé 5 097 cas : 1 716 en visiteur, 1 570 en USER et 1 811 en ADMIN. Aucune erreur 500 et aucune donnée invalide acceptée. Il reste 13 échecs, tous examinés un par un : 12 viennent de deux règles volontairement plus strictes que le contrat, 1 vient de l'ordre des contrôles (section 5).

**Un résultat trop beau.** Une première exécution de la passe 3 donnait moins d'échecs que prévu. En réalité, Schemathesis ne savait pas lire l'expression `\p{Cc}` du contrat et avait renoncé à tester cinq opérations. Nous avons réécrit cette règle avec des intervalles équivalents, puis tout relancé. Les chiffres du tableau viennent de l'exécution complète.

### 4.4 OWASP ZAP (analyse dynamique)

Analyse passive du frontend et analyse active de l'API, avec un compte ADMIN fictif.

*Tableau 4 : Alertes OWASP ZAP avant et après correction*

| Alerte ZAP | Cible | Niveau | Passe 1 | Passe 3 | Conclusion |
|---|---|---|:-:|:-:|---|
| SQL Injection (40018) | API | Haut | 1 | 0 | Faux positif, démontré par SC-09 |
| Erreur serveur (100000) | API | Bas | 9 | 0 | VULN-02, corrigée |
| En-tête CORP absent ou trop large (90004) | API | Bas | 5 | 0 | VULN-04, corrigée |
| En-tête COEP absent (90004) | Frontend | Bas | 3 | 0 | VULN-04, corrigée |
| Commentaire suspect (10027) | Frontend | Information | 1 | 1 | Mot « admin » dans le JavaScript compilé, aucun secret |
| Contenu mis en cache (10049) | Frontend | Information | 5 | 5 | Fichiers publics seulement |
| Application web moderne (10109) | Frontend | Information | 1 | 2 | Simple constat |

Les réponses 4xx, le contenu non stockable et la requête de connexion détectée sur l'API sont aussi des informations, sans action nécessaire. La passe 3 a exécuté les mêmes règles que la passe 1 : 120 règles réussies sur l'API et 65 sur le frontend, aucune alerte de niveau bas ou plus.

**Deux analyses rejetées.** ZAP télécharge une partie de ses règles à chaque lancement. Deux fois pendant la passe 3, ce téléchargement a échoué sans message et la règle 90004 n'a pas été exécutée. Le bilan semblait parfait, mais il était incomplet. Nous l'avons vu en comparant les règles des deux passes. Le script installe maintenant ces règles une seule fois et s'arrête si elles manquent. L'analyse complète a alors montré que notre première correction de l'en-tête CORP était trop faible.

### 4.5 Burp Suite Community

Audit manuel du 27 décembre 2026, avec le navigateur intégré de Burp et le compte USER de Bob. La requête de connexion a été interceptée, puis cinq requêtes ont été modifiées à la main.

*Tableau 5 : Attaques manuelles avec Burp Suite*

| Manipulation | Requête modifiée | Réponse | Captures |
|---|---|:-:|:-:|
| Lire la commande d'un autre | `GET /api/orders/4` devient `/3`, commande d'Alice, avec le jeton de Bob | 404 | 04, 05 |
| Appeler une route ADMIN | `GET /api/admin/users` avec le jeton de Bob | 403 | 06 |
| Falsifier un jeton | Premier caractère de la signature changé | 401 | 07 |
| Falsifier une quantité | `"quantity": 2` devient `-1` dans une requête interceptée | 400 | 09, 10 |
| Imposer un total | `"total": 1` ajouté à `POST /api/orders` | 400 | 11, 12 |

Les cinq attaques sont refusées et aucun nouveau défaut n'a été trouvé. Les causes ont été vérifiées. Bob obtient 200 pour sa propre commande. Le jeton falsifié a été refusé cinq minutes avant l'expiration du jeton d'origine. La même requête avec une quantité de 1, envoyée par script, est acceptée. Aucune commande n'a été créée avec le total imposé.

Les captures numérotées sont dans `docs/evidence/burp/`, jetons masqués.

## 5. Tri des alertes

*Tableau 6 : Décision prise pour chaque alerte*

| Alerte | Outil | Décision | Preuve |
|---|---|---|---|
| SQL Injection (40018), champ `address` de `POST /api/orders` | ZAP, passe 1 | **Faux positif** | SC-09 |
| Erreur serveur (100000, ST101, ST102) | ZAP, Schemathesis | Confirmé : VULN-02 | Section 6 |
| Donnée invalide acceptée (ST201) | Schemathesis, passe 2 | Confirmé : VULN-03 | Section 6 |
| CORP et COEP absents (90004) | ZAP, passe 1 | Confirmé : VULN-04 | Section 6 |
| `imageUrl` peut être nul alors que le contrat l'interdit (ST108) | Schemathesis, passe 1 | Erreur de documentation, corrigée | Absent des passes 2 et 3 |
| Donnée valide refusée (ST202) | Schemathesis | Choix assumé : `1.0` n'est pas un entier et un mot de passe courant est refusé | Réponse 400 |
| 401 au lieu de 405 sur `PUT /api/auth/*` (ST204) | Schemathesis | Choix assumé : l'authentification est vérifiée avant la méthode | Réponse 401 |

**Pourquoi l'alerte SQL est fausse.** ZAP a envoyé une adresse terminée par `AND 1=1 --`, puis une autre par `OR 1=1 --`. Il a reçu deux réponses différentes et en a déduit une injection. En réalité, la première commande avait vidé le panier : la seconde a donc échoué pour une raison métier. SC-09 le démontre. Avec un panier vide, les deux valeurs donnent 409. Avec un panier rempli, les deux donnent 201 et l'adresse est enregistrée comme un simple texte. Le code confirme l'analyse : la valeur passe par une requête paramétrée.

## 6. Vulnérabilités confirmées

### VULN-01 : survente par commandes simultanées

*Tableau 7 : Fiche VULN-01*

| Champ | Contenu |
|---|---|
| Catégorie | OWASP Top 10:2025, A06 Insecure Design. Menace M05 |
| Composant | `POST /api/orders`, classe `OrderService` |
| Gravité | Moyenne : vraisemblance 2, impact 2, score 4 |
| Découverte | Test d'intégration `deuxCommandesSimultaneesNeVendentPasPlusQueLeStock` |

**Description.** Le stock était bien lu avec un verrou en base. Mais les produits avaient déjà été chargés avec le panier, avant la pose du verrou. Hibernate gardait cette première version en mémoire et la seconde commande travaillait donc avec un stock périmé.

**Reproduction.** Un produit a 6 unités en stock. Deux clients en mettent chacun 4 dans leur panier, puis commandent au même instant.

**Preuve technique**, extraite de `reports/results/junit/survente-avant-correction.txt` :

```text
Tests run: 14, Failures: 1, Errors: 0, Skipped: 0
Expecting actual:   [201, 201]
to contain exactly: [201, 409]
```

**Impact.** Huit unités vendues pour six disponibles. Un client malveillant peut provoquer la situation volontairement.

**Correction.** Le panier est lu sans charger les produits. Leur première lecture se fait sous verrou (`SELECT … FOR UPDATE`), dans une seule transaction.

**Résultat après correction.** Le même test obtient `[201, 409]` et le stock final vaut 2.

### VULN-02 : erreurs 500 sur des requêtes mal formées

*Tableau 8 : Fiche VULN-02*

| Champ | Contenu |
|---|---|
| Catégorie | OWASP Top 10:2025, A10 Mishandling of Exceptional Conditions. API8:2023. Menace M14 |
| Composant | Toutes les routes, y compris publiques |
| Gravité | Moyenne : vraisemblance 3, impact 1, score 3 |
| Découverte | Schemathesis (ST101, ST102) et ZAP (100000), passe 1 |

**Description.** Un paramètre sans nom, ou un en-tête `multipart/form-data` sans délimiteur, provoquait une exception que l'application n'avait pas prévue.

**Reproduction.**

```bash
curl 'http://127.0.0.1:8480/api/products?=false'
```

**Preuve technique**, extraite de `reports/results/schemathesis/passe-1-anonyme.txt` :

```text
[500] Internal Server Error:
{"detail":"Une erreur interne est survenue.","status":500,"title":"Internal Server Error","incident":"335becaa-…"}
```

**Impact.** Aucun détail technique n'était divulgué. En revanche, un visiteur anonyme pouvait remplir le journal avec une trace complète par requête et y noyer les vrais incidents.

**Correction.** Le gestionnaire central traite ces deux exceptions comme des erreurs du client, sans trace dans le journal. Les requêtes bloquées par le pare-feu HTTP de Spring Security ont reçu le même format de réponse.

**Résultat après correction.** La requête ci-dessus répond 400. Schemathesis ne trouve plus aucune erreur 500 dans les passes 2 et 3. SC-07 rejoue les deux cas à chaque exécution.

### VULN-03 : caractères de contrôle Unicode acceptés

*Tableau 9 : Fiche VULN-03*

| Champ | Contenu |
|---|---|
| Catégorie | OWASP Top 10:2025, A05 Injection (validation des entrées) |
| Composant | Champs de texte : nom, adresse, ville, fiche produit |
| Gravité | Basse : vraisemblance 2, impact 1, score 2 |
| Découverte | Schemathesis (ST201), passe 2 |

**Description.** La liste blanche utilisait `\p{Cntrl}`. En Java, cette classe ne couvre par défaut que les caractères ASCII. Les caractères de contrôle U+0080 à U+009F passaient donc la validation.

**Preuve technique**, extraite de `reports/results/schemathesis/passe-2-user.txt` :

```text
Schema-violating request accepted
[200] OK
curl -X PUT … -d '{"name": "\u00d7\udbd9\udd5c\u009b"}' http://127.0.0.1:8482/api/users/me
```

**Impact.** Limité. Ces caractères sont invisibles dans l'interface. Certains terminaux interprètent U+009B comme le début d'une commande d'affichage, ce qui pourrait tromper une personne qui lit les données brutes.

**Correction.** La règle exclut maintenant tous les caractères de contrôle Unicode, et le même défaut a été corrigé dans le journal de sécurité.

**Résultat après correction.** Le test `lesCaracteresDeControleUnicodeSontRefuses` obtient 400 pour U+0007, U+0085 et U+009B. ST201 est absent de la passe 3.

### VULN-04 : en-têtes d'isolation absents

*Tableau 10 : Fiche VULN-04*

| Champ | Contenu |
|---|---|
| Catégorie | OWASP Top 10:2025, A02 Security Misconfiguration. API8:2023 |
| Composant | Réponses de l'API et du serveur nginx |
| Gravité | Basse : vraisemblance 1, impact 1, score 1 |
| Découverte | ZAP (90004), passe 1 |

**Description.** L'API n'envoyait pas `Cross-Origin-Resource-Policy` et le frontend n'envoyait pas `Cross-Origin-Embedder-Policy`.

**Reproduction.** `curl -I http://localhost:8480/api/products` et `curl -I http://localhost:5173/`.

**Preuve technique**, extraite de `reports/results/zap/passe-1-api.txt` :

```text
WARN-NEW: Cross-Origin-Resource-Policy Header Missing or Invalid [90004] x 10
```

**Impact.** Une autre page pouvait inclure certaines réponses publiques comme ressources. C'est une défense en profondeur : aucune fuite n'a été démontrée.

**Correction.** `Cross-Origin-Embedder-Policy: require-corp` sur le frontend. Sur l'API, une première correction utilisait `Cross-Origin-Resource-Policy: same-site`. ZAP a signalé cette valeur comme trop large. L'API envoie maintenant `same-origin`. L'interface n'est pas gênée, car cet en-tête ne s'applique pas aux appels CORS qu'elle utilise.

**Résultat après correction.** Les en-têtes sont présents : `curl -I` renvoie `Cross-Origin-Resource-Policy: same-origin` sur l'API et `Cross-Origin-Embedder-Policy: require-corp` sur le frontend. La règle 90004 passe sur les deux cibles en passe 3. Un test JUnit et SC-07 vérifient l'en-tête de l'API.

## 7. Matrice avant / après

La première version contenait déjà les protections prévues par STRIDE. Nous n'avons pas affaibli l'application pour fabriquer un « avant ». Les lignes concernées indiquent donc « Attaque refusée dès la passe 1 ».

*Tableau 11 : Matrice avant / après*

| Test | Avant (passe 1) | Après (passe 3) |
|---|---|---|
| IDOR / BOLA | Attaque refusée dès la passe 1 : 404 | 404 |
| Accès administrateur par un USER | Attaque refusée dès la passe 1 : 403 | 403 |
| Injection SQL et HTML | Attaque refusée dès la passe 1 : 400 | 400 |
| Caractères de contrôle Unicode | **Acceptés : 200** (passe 2) | Refusés : 400 |
| Configuration CORS | Origine inconnue refusée dès la passe 1 : 403 | 403 |
| En-têtes CORP et COEP | **Absents** | Présents |
| Authentification JWT | Faux jetons refusés dès la passe 1 : 401 | 401 |
| Requêtes mal formées | **Erreur 500** | Erreur 400 neutre |
| Commandes simultanées | **Survente : `[201, 201]`** | `[201, 409]` |

## 8. Risques résiduels

*Tableau 12 : Risques résiduels*

| Risque | Niveau | Traitement proposé |
|---|---|---|
| Pas de TLS ni de HSTS : l'application est locale | Haut hors du poste local | Serveur TLS et HSTS avant toute mise en ligne |
| Jeton lisible par un script injecté (`sessionStorage`) | Moyen | CSP stricte déjà en place ; à terme, cookie `HttpOnly` avec protection CSRF |
| Compteurs de tentatives en mémoire, perdus au redémarrage | Moyen | Compteurs partagés, par exemple dans Redis |
| Pas de second facteur | Moyen | Second facteur pour les comptes ADMIN |
| L'inscription révèle qu'une adresse existe déjà | Bas | Réponse identique et confirmation par e-mail |
| Journal de sécurité local, non signé | Bas | Envoi vers un serveur de journaux distinct |

## 9. Limites de l'audit

- Le groupe a audité son propre code. Un regard extérieur trouverait peut-être d'autres défauts.
- L'audit manuel avec Burp Suite se limite à cinq attaques, avec un seul compte USER.
- Les outils automatiques trouvent mal les défauts de logique : VULN-01 vient d'un test écrit à la main.
- Les tests n'ont porté ni sur la disponibilité sous forte charge, ni sur le système hôte.
