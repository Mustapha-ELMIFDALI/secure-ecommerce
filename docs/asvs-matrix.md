# Matrice de vérification OWASP ASVS 5.0.0

Référentiel : *OWASP Application Security Verification Standard* 5.0.0. Les numéros viennent du fichier CSV officiel de cette version. Les énoncés sont résumés en français.

**28 exigences vérifiées : 24 conformes, 4 non conformes.** Le sujet en demande huit. Les écarts sont expliqués en section 3.

Codes utilisés dans la colonne « Vérification » :

- `SC-xx` : scénario de [`scenarios.py`](../tests/security/scenarios.py), résultats dans `reports/results/scenarios/passe-3.json`.
- `JUnit` : test de `SecurityIntegrationTest`, résultats dans `reports/results/junit/version-finale.txt`.
- `Code` : lecture du code source, sans test automatique.

## 1. Synthèse

| Domaine demandé par le sujet | Exigences | Conformes |
|---|:-:|:-:|
| Authentification | 8 | 6 |
| Gestion des sessions et des jetons | 6 | 6 |
| Contrôle d'accès | 5 | 5 |
| Validation des entrées et règles métier | 3 | 3 |
| Configuration, erreurs et journal | 6 | 4 |

## 2. Matrice

### Authentification

| Exigence | Niveau | Énoncé résumé | Protection en place | Vérification | Résultat |
|---|:-:|---|---|---|---|
| 6.2.1 | L1 | Mot de passe d'au moins 8 caractères | 10 caractères au minimum | JUnit `lesMotsDePasseSontHachesEtLesPlusCourantsRefuses` | Conforme |
| 6.2.4 | L1 | Refus des 3 000 mots de passe les plus courants qui respectent la politique | Liste de 3 000 mots de passe de 10 caractères ou plus | SC-06, JUnit (même test) | Conforme |
| 6.2.5 | L1 | Aucune règle de composition imposée | Seules la longueur et la liste sont contrôlées | Code `AcceptablePassword` | Conforme |
| 6.2.8 | L1 | Mot de passe vérifié tel quel, sans troncature | Plus de 72 octets refusés, car BCrypt ignorerait la suite | JUnit `leMotDePasseEstVerifieTelQuel` et test précédent | Conforme |
| 6.3.1 | L1 | Protection contre la force brute | 5 essais par compte et par IP, 50 par IP, sur 15 minutes | SC-05, JUnit `lesTentativesRepeteesSontBloqueesMemeEnParallele` | Conforme |
| 11.4.2 | L2 | Mots de passe stockés avec une fonction de hachage lente | BCrypt, coût 12 | JUnit (préfixe de l'empreinte), Code | Conforme |
| 6.3.3 | L2 | Authentification à plusieurs facteurs | Aucune | Code | **Non conforme** |
| 6.3.8 | L3 | Impossible de deviner si un compte existe | Connexion : message et temps de calcul identiques. Inscription : réponse 409 | SC-05, Code | **Non conforme** |

### Gestion des sessions et des jetons

| Exigence | Niveau | Énoncé résumé | Protection en place | Vérification | Résultat |
|---|:-:|---|---|---|---|
| 7.4.1 | L1 | Une session terminée ne peut plus servir | Champ `ver` comparé à `users.token_version` | SC-04, JUnit `laDeconnexionEtLeChangementDeMotDePasseRevoquentLesJetons` | Conforme |
| 7.4.3 | L2 | Fermeture des autres sessions après un changement de mot de passe | Tous les jetons du compte sont révoqués | JUnit (même test) | Conforme |
| 9.1.1 | L1 | Signature du jeton contrôlée | HMAC-SHA256 vérifié avant toute lecture | SC-04, JUnit `lesJetonsInvalidesSontRefuses` | Conforme |
| 9.1.2 | L1 | Algorithmes sur liste blanche, jamais `none` | HS256 seulement | JUnit (jeton `alg: none`) | Conforme |
| 9.2.1 | L1 | Période de validité contrôlée | `exp` obligatoire, 30 minutes | JUnit (jeton expiré, jeton sans date) | Conforme |
| 9.2.3 | L2 | Audience contrôlée | `aud` et `iss` comparés aux valeurs attendues | JUnit (autre audience, autre émetteur) | Conforme |

### Contrôle d'accès

| Exigence | Niveau | Énoncé résumé | Protection en place | Vérification | Résultat |
|---|:-:|---|---|---|---|
| 8.2.1 | L1 | Accès aux fonctions limité aux profils autorisés | Règles par URL et `@PreAuthorize`, refus par défaut | SC-03, JUnit `lesRoutesAdminSontRefuseesAuxUtilisateurs` | Conforme |
| 8.2.2 | L1 | Accès aux données limité (IDOR, BOLA) | Recherche par identifiant **et** propriétaire | SC-01, SC-02, JUnit `uneCommandeNEstLisibleQueParSonProprietaireOuUnAdmin` | Conforme |
| 8.2.3 | L2 | Accès aux champs limité (BOPLA) | DTO dédiés, champ inconnu refusé | SC-03, SC-08, JUnit `leRoleNePeutPasEtreChoisiParLeClient` | Conforme |
| 8.3.1 | L1 | Autorisation décidée par le serveur | Rôle relu en base à chaque requête ; l'interface ne fait que masquer | SC-03 (appels directs à l'API) | Conforme |
| 15.3.3 | L2 | Protection contre l'affectation de masse | `role`, `price` et `total` provoquent une erreur 400 | SC-03, SC-08 | Conforme |

### Validation des entrées et règles métier

| Exigence | Niveau | Énoncé résumé | Protection en place | Vérification | Résultat |
|---|:-:|---|---|---|---|
| 1.2.4 | L1 | Requêtes paramétrées | Spring Data JPA, aucun SQL construit par concaténation | SC-06, SC-09, Semgrep, ZAP | Conforme |
| 2.2.1 | L1 | Entrées validées par liste blanche et bornes | Bean Validation sur chaque DTO | SC-06, SC-08, Schemathesis | Conforme |
| 2.3.4 | L2 | Verrou sur les ressources en quantité limitée | `SELECT … FOR UPDATE` sur les produits | JUnit `deuxCommandesSimultaneesNeVendentPasPlusQueLeStock` | Conforme |

### Configuration, erreurs et journal

| Exigence | Niveau | Énoncé résumé | Protection en place | Vérification | Résultat |
|---|:-:|---|---|---|---|
| 3.4.2 | L1 | CORS limité à des origines de confiance | Une origine exacte, joker refusé au démarrage | SC-07, JUnit `corsEnTetesEtActuatorSontRestreints` | Conforme |
| 3.4.3 | L2 | Content-Security-Policy avec `object-src 'none'` et `base-uri 'none'` | CSP sans script externe ni code en ligne | ZAP passif, en-têtes relevés | Conforme |
| 13.4.5 | L2 | Documentation et supervision non exposées sans décision explicite | Seul `/actuator/health` répond ; Swagger désactivé par défaut | SC-07, JUnit (même test) | Conforme |
| 16.5.1 | L2 | Message d'erreur neutre | Gestion centralisée, détail gardé dans le journal | SC-07, JUnit `lesErreursNeRevelentAucunDetailTechnique` | Conforme |
| 3.4.1 | L1 | En-tête HSTS | Absent : l'application locale est en HTTP | En-têtes relevés | **Non conforme** |
| 12.2.1 | L1 | TLS pour tous les échanges avec le client | Absent en local | Configuration Docker | **Non conforme** |

## 3. Écarts et traitement proposé

| Exigence | Raison | Traitement avant une mise en production |
|---|---|---|
| 3.4.1 et 12.2.1 | Projet local. Les ports ne sont ouverts que sur `127.0.0.1`. | Placer un serveur TLS devant l'application et activer HSTS pour un an au moins. |
| 6.3.3 | Hors du périmètre du module. | Ajouter un second facteur, d'abord pour les comptes ADMIN. |
| 6.3.8 | L'inscription dit clairement qu'une adresse est déjà utilisée. Le risque est limité par 20 inscriptions par IP sur 15 minutes. | Répondre toujours de la même façon et confirmer l'inscription par e-mail. |
