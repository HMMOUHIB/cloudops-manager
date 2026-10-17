---
title: "CloudOps Manager - Rapport technique"
subtitle: "Projet intégré NestJS / Next.js / Cloud Management"
author: "Projet réalisé individuellement"
date: "Octobre 2026"
---

# CloudOps Manager

**Rapport technique du projet intégré NestJS, Next.js et Cloud Management**

Projet réalisé **individuellement** (aucun autre contributeur) · Durée du cahier des charges : 8 semaines · Évaluation : /20

\newpage

# Table des matières

1. Introduction
2. Analyse des besoins
3. Architecture générale
4. Conception de la base de données
5. Le backend NestJS
6. Authentification et sécurité
7. Monitoring simulé, alertes et incidents
8. Le frontend Next.js
9. Tests et qualité du code
10. Docker, intégration continue et déploiement
11. Difficultés rencontrées et solutions
12. Limites et perspectives
13. Conclusion
14. Annexes

\newpage

# 1. Introduction

## 1.1 Contexte

Une entreprise fictive souhaite centraliser la gestion de ses **projets**, de ses **serveurs** et de ses **applications cloud**. Les équipes d'exploitation doivent voir en un coup d'œil quels serveurs fonctionnent, être prévenues quand un seuil est dépassé et suivre le traitement des incidents. Le cahier des charges impose une plateforme web full-stack : **Next.js** côté interface, **NestJS** côté API, **PostgreSQL** avec un ORM, une authentification **JWT** avec contrôle d'accès par rôle, et une livraison sous forme de conteneurs **Docker**.

## 1.2 Objectifs

- Gérer les projets, équipes, environnements, serveurs (VPS/VM) et applications.
- Superviser les serveurs : mesures CPU, mémoire et stockage, historique, disponibilité, graphiques.
- Définir des règles d'alerte à seuils configurables, générer des alertes et suivre des incidents.
- Afficher un tableau de bord avec compteurs, indicateurs et graphiques filtrables.
- Garantir la sécurité côté serveur avec trois rôles : **ADMIN**, **DEVOPS**, **VIEWER**.
- Livrer un dépôt reproductible : migrations, jeu de données de démonstration, tests, Docker, documentation.

## 1.3 Périmètre et honnêteté sur l'état du projet

Le cahier des charges autorise des **données de monitoring simulées**. C'est le choix retenu : aucune mesure n'est prise sur une vraie machine, et l'interface l'indique en permanence (« Simulated metrics »). Le générateur est déterministe et remplaçable par une vraie source de mesures (section 7).

Deux éléments n'ont **pas pu être vérifiés** dans l'environnement de développement, et ce rapport ne prétend pas le contraire :

- **Docker n'est pas installé** sur la machine de développement : les Dockerfiles, le fichier Compose et le workflow GitHub Actions sont écrits, mais les images n'y ont pas été construites. Une vérification partielle a été faite (section 10).
- **Aucun déploiement** sur un serveur distant n'a été réalisé.

Tout le reste (API, base de données, interface, tests) a été exécuté et vérifié ; les chiffres cités proviennent de commandes réellement lancées.

## 1.4 Organisation du travail

Le projet a été conduit seul. L'historique Git reflète ce travail individuel (commits par grandes étapes : backend, frontend, livraison, documentation). Le planning en huit semaines du cahier des charges a servi de feuille de route pour l'**ordre** des étapes (document `IMPLEMENTATION_PLAN.md`), non comme un calendrier réellement étalé.

\newpage

# 2. Analyse des besoins

## 2.1 Acteurs

| Acteur | Rôle dans le système |
|---|---|
| **Viewer** | Consulte dashboard, serveurs, applications, métriques, alertes et incidents de son périmètre. Ne modifie rien. |
| **DevOps** | Tout ce que fait le Viewer, plus la gestion des environnements, serveurs, applications, règles d'alerte, l'acquittement des alertes et le traitement des incidents, dans son périmètre. |
| **Admin** | Tout, plus la gestion des utilisateurs et des rôles, des équipes, des projets et des affectations. |

## 2.2 Exigences fonctionnelles

| Module | Exigence réalisée |
|---|---|
| Authentification | Connexion, inscription (VIEWER uniquement, désactivable), création de l'administrateur par le seed, profil, changement de mot de passe, déconnexion avec révocation du jeton |
| Projets | CRUD, équipe propriétaire, affectations directes d'utilisateurs, environnements, filtres par statut et équipe |
| Serveurs | CRUD : fournisseur, région, CPU, RAM, stockage, IP, statut ; filtres projet, statut, fournisseur ; recherche par nom, IP, région |
| Applications | CRUD, version, statut, serveur ; l'environnement est déduit du serveur |
| Monitoring | Échantillons CPU/mémoire/stockage/temps de réponse/disponibilité, historique agrégé par intervalles, disponibilité sur 24 h, graphiques, rafraîchissement périodique |
| Alertes | Règles à seuil (supérieur ou inférieur à), gravité, une alerte par couple règle/serveur, résolution automatique, acquittement |
| Incidents | Création manuelle ou automatique (alerte critique), cycle de vie contrôlé, chronologie, commentaires, assignation |
| Dashboard | Compteurs, répartition des serveurs par état, alertes par gravité, disponibilité, moyennes, tendances, frise de disponibilité par serveur, activité récente |

## 2.3 Exigences non fonctionnelles

- **Sécurité** : le backend est la seule barrière ; le masquage de boutons n'est qu'un confort.
- **Fiabilité** : validation de toutes les entrées, erreurs centralisées, pas de fuite d'informations internes.
- **Reproductibilité** : migrations versionnées, seed idempotent, variables d'environnement, tests automatisés.
- **Honnêteté des données** : toute donnée simulée est étiquetée comme telle.

Les diagrammes de cas d'utilisation, de classes, d'entités-relations et de séquence se trouvent dans `docs/ARCHITECTURE_ET_UML.md` (format Mermaid, versionné avec le code).

\newpage

# 3. Architecture générale

## 3.1 Vue d'ensemble

L'application comporte trois conteneurs logiques : **web** (Next.js), **api** (NestJS) et **db** (PostgreSQL). Le schéma d'architecture complet figure dans `ARCHITECTURE_ET_UML.md`, section 2.

Le choix le plus structurant est que **le navigateur ne communique qu'avec Next.js**. Le flux est le suivant :

1. À la connexion, la route `/api/auth/login` de Next.js appelle l'API NestJS et, si les identifiants sont valides, place le JWT dans un **cookie `httpOnly`**, `SameSite=Lax`.
2. Chaque appel de données passe par `/api/proxy/*`. Ce *route handler* lit le cookie, ajoute l'en-tête `Authorization: Bearer` et relaie la requête vers l'API en utilisant l'adresse **interne** (`http://api:4000` dans Docker).
3. Si l'API répond 401 (jeton expiré ou révoqué), le cookie est supprimé et l'utilisateur est renvoyé à la page de connexion.

Ce choix apporte trois bénéfices : le jeton est hors de portée du JavaScript de la page (protection contre le vol par XSS) ; il n'y a aucun problème de CORS pour l'application ; et le piège classique de Docker, où le navigateur ne peut pas résoudre le nom `api`, disparaît.

## 3.2 Organisation du dépôt

Un **monorepo npm workspaces** : `apps/api` (NestJS), `apps/web` (Next.js), `docs`, `scripts`, `docker-compose.yml`, `.github/workflows`. Les commandes racines (`npm run lint`, `npm test`, `npm run build`...) pilotent les deux applications.

## 3.3 Technologies

| Couche | Choix | Raison |
|---|---|---|
| API | NestJS 12, TypeScript | Modules, injection de dépendances, guards, pipes, intégration Swagger |
| ORM | Prisma 7 + adaptateur `pg` | Schéma typé, migrations versionnées, relations explicites |
| Base | PostgreSQL 17 | Relationnel, contraintes d'intégrité, fonctions de date pour l'agrégation (`date_bin`) |
| Interface | Next.js 16 (App Router), Tailwind CSS 4, SWR, Recharts | Routage par fichiers, route handlers, récupération de données avec rafraîchissement |
| Tests | Jest (ESM), React Testing Library | Exigé par le cahier des charges |
| Livraison | Docker, Compose, GitHub Actions | Exigé / bonus |

\newpage

# 4. Conception de la base de données

## 4.1 Entités

Le schéma Prisma (`apps/api/prisma/schema.prisma`) compte **14 modèles** reliés par des clés étrangères, pour un minimum exigé de 8.

| Domaine | Entités |
|---|---|
| Identité et équipes | `User`, `Team`, `TeamMembership` |
| Organisation | `Project`, `ProjectAssignment`, `Environment` |
| Infrastructure | `Server`, `Application` |
| Supervision | `Metric`, `AlertRule`, `Alert` |
| Exploitation | `Incident`, `IncidentEvent`, `ActivityLog` |

## 4.2 Relations et intégrité

- **Chaîne de propriété** : `Project → Environment → Server → Application / Metric / Alert`. Un serveur n'a pas de colonne « projet » : son projet se déduit de son environnement. Aucune donnée relationnelle n'est dupliquée.
- **Relations plusieurs-à-plusieurs** matérialisées par des tables de liaison : `TeamMembership` (utilisateurs ↔ équipes) et `ProjectAssignment` (utilisateurs ↔ projets).
- **Suppression** : cascade le long de la chaîne (supprimer un projet supprime ses environnements, serveurs, applications, métriques et alertes) ; `SET NULL` pour les liens facultatifs (l'équipe d'un projet, l'auteur d'un événement), afin de ne jamais perdre l'historique.
- **Unicité** : e-mail utilisateur, nom d'équipe, nom de projet, `(projet, environnement)`, `(environnement, serveur)`, `(serveur, application)`, `(équipe, utilisateur)`, `(projet, utilisateur)`. Une violation devient une réponse HTTP 409 claire.
- **Index** : `Metric(serverId, recordedAt DESC)` pour l'historique, `Alert(ruleId, serverId, status)` pour la détection de doublons, `Incident(status, startedAt DESC)` pour les listes paginées.
- **Types** : pourcentages et seuils en `Float` (valeurs 0–100), tailles en entiers (Mo, Go), états en **énumérations PostgreSQL** (rôles, statuts, gravités, types d'environnement...).

## 4.3 Sécurité des données

Seul le **hachage bcrypt** du mot de passe est stocké. Le champ `tokenVersion` de l'utilisateur permet de révoquer d'un coup tous ses jetons : il est incrémenté à la déconnexion, au changement de mot de passe, au changement de rôle et à la désactivation du compte.

## 4.4 Migrations et jeu de données

Une migration initiale (`prisma/migrations/20261017184813_init`) crée tout le schéma ; elle a été appliquée sur trois bases vides (développement, tests, simulation de production). Le script de **seed** (`src/seed/seed.ts`) crée l'administrateur (jamais écrasé s'il existe) puis, si `SEED_DEMO_DATA=true`, un jeu de démonstration : 5 comptes (1 admin, 2 DevOps, 2 Viewers), 2 équipes, 3 projets, 6 environnements, 9 serveurs répartis sur 7 fournisseurs, 12 applications, 18 règles d'alerte, 24 h d'historique de mesures, un incident clos avec sa chronologie. Il est **idempotent** : relancé, il ne crée rien de plus. Il démarre le contexte NestJS et utilise donc le vrai pipeline de monitoring pour produire les alertes initiales.

\newpage

# 5. Le backend NestJS

## 5.1 Structure

Chaque domaine est un module NestJS séparé (contrôleur, service, DTO) : `auth`, `users`, `teams`, `projects`, `environments`, `servers`, `applications`, `monitoring`, `alert-rules`, `alerts`, `incidents`, `dashboard`, `health`, plus des modules transverses globaux (`prisma`, `common/access`, `activity`).

## 5.2 API REST

L'API expose **68 opérations** documentées (le minimum exigé est 20), listées dans `docs/API_ENDPOINTS.md`. Ce fichier est **généré** à partir du document OpenAPI de l'API en fonctionnement (`scripts/gen-api-docs.mjs`) ; les rôles autorisés y sont lus dans une extension `x-roles` publiée par le décorateur `@Roles`. La documentation ne peut donc pas diverger du code.

Les routes suivent une convention uniforme : collection (`GET/POST /servers`), ressource (`GET/PATCH/DELETE /servers/{id}`), actions explicites (`POST /alerts/{id}/acknowledge`, `POST /incidents/{id}/status`). Le préfixe global est `/api` et Swagger UI est servi sur `/api/docs`.

## 5.3 Validation et erreurs

- **DTO** décorés avec `class-validator`. Le `ValidationPipe` global est configuré avec `whitelist`, `forbidNonWhitelisted` et `transform` : un champ inconnu (par exemple `role` envoyé à la route de profil) est **rejeté** avec un code **422** et la liste des messages.
- Les paramètres d'URL sont validés par `ParseUUIDPipe` : un identifiant mal formé est refusé (400) avant d'atteindre la base.
- Un **filtre d'exceptions global** donne un format de réponse unique (`statusCode`, `error`, `message`, `errors`, `path`, `timestamp`) et traduit les erreurs Prisma connues (409 conflit d'unicité, 404 introuvable, 409 contrainte de relation). Toute erreur inattendue devient un 500 générique **sans détail interne** (testé).

## 5.4 Pagination, recherche, filtres, tri

Tous les endpoints de liste partagent `PageQueryDto` : `page`, `limit` (maximum 100), `search`, `sortBy`, `order`, et répondent `{ items, meta: { page, limit, total, totalPages } }`. Chaque ressource ajoute ses filtres (statut, projet, fournisseur, gravité...). Le tri passe par une **liste blanche** de champs : une valeur inconnue ou malveillante retombe sur le tri par défaut (testé avec une chaîne ressemblant à de l'injection SQL). Les requêtes SQL brutes (agrégation de l'historique) utilisent exclusivement des **paramètres liés** via `Prisma.sql`.

## 5.5 Configuration et journalisation

La configuration passe par des variables d'environnement validées au démarrage : l'API **refuse de démarrer** si `JWT_SECRET` est absent, trop court (< 32 caractères) ou contient `CHANGE_ME` en production. Les journaux n'enregistrent jamais d'identifiants ni de jetons (un échec de connexion produit un simple « Failed login attempt »).

\newpage

# 6. Authentification et sécurité

## 6.1 Authentification JWT

La route `POST /api/auth/login` vérifie l'e-mail et le mot de passe (bcrypt) et renvoie un jeton signé avec expiration (1 h par défaut) et le profil, sans le hachage. Mesures prises :

- Le message d'échec est **identique** pour un mot de passe faux, un e-mail inconnu et un compte désactivé ; un hachage factice est comparé quand l'e-mail est inconnu, pour que le **temps de réponse** ne révèle pas quels e-mails existent.
- Le mot de passe doit contenir de 8 à 72 caractères avec au moins une lettre et un chiffre (72 est la limite de bcrypt).
- La `JwtStrategy` ne fait pas confiance au contenu du jeton : à chaque requête, elle **relit l'utilisateur en base**, vérifie qu'il est actif et que `tokenVersion` correspond. Désactiver un compte ou changer un rôle prend donc effet **immédiatement**, et la déconnexion invalide réellement le jeton, ce que les JWT sans état ne permettent pas d'habitude.

## 6.2 Autorisation par rôle

Trois guards globaux s'exécutent dans cet ordre : **limite de débit → `JwtAuthGuard` → `RolesGuard`**. Une route est protégée par défaut ; seules `login`, `register` et `health` sont marquées `@Public()`. Le décorateur `@Roles('ADMIN', 'DEVOPS')` restreint une action. La matrice complète est dans `ARCHITECTURE_ET_UML.md` (section 8) et dans le README.

## 6.3 Autorisation par ressource (protection contre les IDOR)

Le rôle ne suffit pas : deux DevOps de projets différents ne doivent pas se voir. La classe `AccessService` définit **une seule fois** ce qu'un utilisateur peut voir : un ADMIN voit tout ; les autres voient les projets auxquels ils sont **affectés directement** ou dont l'**équipe** les compte parmi ses membres. La visibilité des environnements, serveurs, applications, métriques, alertes et incidents en découle par la chaîne de relations. Ce filtre est ajouté à **chaque** requête (listes et détails), y compris pour vérifier le parent lors d'une création (créer un serveur dans l'environnement d'un autre projet répond 404).

Une ressource hors périmètre répond **404** et non 403 : on ne révèle pas qu'elle existe. Les tests e2e vérifient toutes ces situations (lecture, modification, suppression et création inter-équipes).

## 6.4 Autres protections

| Menace | Mesure | Vérification |
|---|---|---|
| Force brute sur la connexion | Limite de 10 tentatives par minute par IP **et** par e-mail, réponse 429 avec `Retry-After` | Test unitaire + essai réel (10 échecs puis 429) |
| Vol de jeton par XSS | Cookie `httpOnly`, `SameSite=Lax` ; jeton jamais exposé à la page | Contrôle des en-têtes `Set-Cookie` |
| CSRF | `SameSite=Lax` + refus des requêtes d'écriture dont l'en-tête `Origin` diffère de l'hôte | POST d'origine étrangère : 403 |
| CORS | Origines autorisées listées dans `CORS_ORIGINS` | Une origine étrangère ne reçoit pas `Access-Control-Allow-Origin` |
| En-têtes de sécurité | `helmet` côté API ; `X-Frame-Options`, `nosniff`, `Referrer-Policy` côté web | Contrôle des en-têtes |
| Injection | DTO + liste blanche de tri + requêtes paramétrées, aucun SQL construit par concaténation | Tests ; revue du code |
| Élévation de privilège | Rôle modifiable uniquement par un ADMIN, jamais par la route de profil ; pas d'auto-modification ; dernier administrateur protégé ; inscription limitée au rôle VIEWER | Tests e2e |
| Secrets | Aucun secret dans le dépôt ; `.env` ignoré ; `.env.example` ne contient que des valeurs `CHANGE_ME` | `git grep` |
| Dépendances | `npm audit --omit=dev` : 0 vulnérabilité | Commande exécutée |
| Exécution de commandes | Aucune route n'exécute de commande système ni ne contacte un hôte fourni par l'utilisateur | Revue du code |

\newpage

# 7. Monitoring simulé, alertes et incidents

## 7.1 Le moteur de simulation

Un **unique** minuteur (`MonitoringEngine`) s'exécute toutes les 30 secondes (variable `MONITORING_INTERVAL_SECONDS`, 0 pour l'arrêter ; jamais démarré pendant les tests). Il est protégé contre le chevauchement : si un cycle n'est pas terminé, le suivant est ignoré. Chaque cycle :

1. lit les serveurs qui ne sont pas en `MAINTENANCE` ;
2. demande un échantillon au `MetricsProvider` ;
3. enregistre une ligne `Metric` ;
4. évalue les règles d'alerte ;
5. met à jour le statut du serveur ;
6. une fois par heure, purge les mesures plus vieilles que `METRICS_RETENTION_DAYS`.

Le fournisseur par défaut (`SimulatedMetricsProvider`) est **déterministe** : l'échantillon est une fonction d'un générateur pseudo-aléatoire (mulberry32) dont la graine combine l'identifiant du serveur et l'instant (par tranche de 30 s), avec une variation journalière sinusoïdale. Un même serveur à un même instant donne donc toujours la même mesure, ce qui rend les démonstrations et les tests reproductibles.

Chaque serveur porte un **scénario de simulation** (`simulationProfile`) : `NORMAL`, `HIGH_CPU` (environ 90 % de CPU), `MEMORY_LEAK` (mémoire qui monte de 55 à 98 % sur un cycle de 2 h), `FLAKY` (hors ligne 4 minutes par heure), `DOWN`. Changer le scénario d'un serveur depuis sa page, puis demander un échantillon, déclenche une alerte à la demande, ce qui est utile en soutenance. Chaque mesure est stockée avec `source = 'SIMULATED'`.

`MetricsProvider` est une classe abstraite fournie par injection de dépendances : brancher un agent réel ou Prometheus consiste à écrire une autre implémentation, sans modifier le reste.

## 7.2 Évaluation des alertes

Une règle surveille une métrique (`CPU_USAGE`, `MEMORY_USAGE`, `STORAGE_USAGE` ou `AVAILABILITY`), un sens (`GT` ou `LT`), un seuil et une gravité ; elle s'applique à un serveur ou à tous ceux d'un projet. Le comportement est le suivant, et chaque point est couvert par un test :

- seuil dépassé et aucune alerte ouverte pour ce couple règle/serveur : **une seule** alerte est créée ;
- seuil toujours dépassé aux cycles suivants : la valeur de l'alerte est mise à jour, **aucun doublon** n'est créé ;
- retour à la normale : l'alerte passe en `RESOLVED` automatiquement, mais seulement quand la valeur est repassée **d'au moins 1 point** sous le seuil (hystérésis), pour qu'une valeur qui oscille autour du seuil ne produise pas une alerte ouverte puis fermée toutes les minutes ;
- serveur injoignable : les règles d'usage sont ignorées (les valeurs à 0 n'auraient pas de sens) et seule la règle de disponibilité s'applique ;
- règle désactivée : ses alertes ouvertes sont fermées au cycle suivant.

Le statut du serveur est **dérivé** : injoignable → `OFFLINE` ; sinon `CRITICAL` si une alerte critique est ouverte, `WARNING` si une alerte d'avertissement l'est, sinon `HEALTHY`. L'évaluation d'un même serveur est sérialisée pour qu'un échantillon manuel ne puisse pas entrer en concurrence avec le moteur.

## 7.3 Incidents

Une alerte **critique** ouvre un incident pour le serveur, ou se rattache à celui qui est déjà ouvert. Un incident peut aussi être créé manuellement. Son cycle de vie est contrôlé côté serveur (`OPEN → INVESTIGATING → RESOLVED → CLOSED`, avec raccourci et réouverture ; voir le diagramme d'états) : toute autre transition répond 409. Chaque événement (création, changement de statut, commentaire, alerte liée) est ajouté à une **chronologie** conservée.

## 7.4 Tableau de bord et agrégation

Chaque chiffre du tableau de bord a une source et un calcul définis (`DashboardService`) : comptes de serveurs par statut, applications par statut, alertes actives par gravité et nombre de serveurs touchés, incidents ouverts, disponibilité (échantillons joignables / échantillons de la période), moyennes CPU/mémoire. Les courbes et la frise de disponibilité utilisent une requête SQL d'agrégation par intervalles (`date_bin`) afin de ne jamais renvoyer des milliers de points. Tous les chiffres respectent le périmètre de l'utilisateur et le filtre de projet. Les tests comparent ces chiffres à des jeux de données connus, y compris le cas « aucune mesure » (valeurs `null` et listes vides, jamais d'erreur).

\newpage

# 8. Le frontend Next.js

## 8.1 Direction visuelle

L'interface a été refondue à partir d'une **maquette de référence** fournie sous forme de vidéo (`ref/clouds.mp4`, un tableau de bord sombre de type « catalogue de jeux »). On en a repris le langage visuel, traduit dans le métier de l'exploitation : un **cadre d'application aux grands angles arrondis** flottant sur un fond lavande, une **barre d'icônes** à gauche, de **grandes tuiles colorées** (orange, violet, bleu, ambre) dont le pictogramme dépasse du coin, des **cartes « affiche »** sélectionnables, et un **panneau de détail** à droite avec des **jauges circulaires**.

| Élément de la référence | Version CloudOps Manager |
|---|---|
| Tuiles colorées | Serveurs, alertes actives, incidents, applications (chacune est un lien) |
| Rangée « récemment joués » | « Needs attention » : serveurs hors ligne, critiques, en avertissement ou en maintenance |
| Cartes d'affiche | Une carte par serveur : couleur stable, statut, frise de disponibilité, nom |
| Panneau de détail | Le serveur choisi : spécifications, jauges CPU / mémoire / disponibilité 24 h, courbe des 6 dernières heures |

Les choix de base : thème sombre par défaut (indigo profond), thème clair en option (mémorisé), police **Manrope** avec chiffres tabulaires pour que les mesures s'alignent, un accent violet. Les couleurs de **statut** (vert, ambre, rouge) sont réservées à l'état des ressources et toujours accompagnées d'un libellé : la couleur n'est jamais le seul signal. Les badges posés sur les illustrations colorées utilisent une pastille sombre pour rester lisibles. La barre latérale affiche icône et libellé court (le nom complet est dans `aria-label`), ce qui garde les 14 destinations repérables, contrairement à une barre d'icônes seules.

La **frise de disponibilité** (48 segments par serveur, construite à partir des vraies données agrégées de l'API) reste l'élément distinctif : elle apparaît sur chaque carte de serveur.

## 8.2 Pages

Dix-huit pages (plus les états « page introuvable » et « accès refusé ») : connexion, tableau de bord, projets (liste et détail), équipes (liste et détail avec gestion des membres), environnements, serveurs (liste et détail avec graphiques), applications (liste et détail), monitoring, règles d'alerte, alertes, incidents (liste et détail avec actions de cycle de vie), utilisateurs et rôles (ADMIN), profil, accès refusé et page introuvable.

## 8.3 Intégration de l'API

- Un **client unique** (`src/lib/api.ts`) centralise les appels, transforme les erreurs en `ApiError` et traduit chaque code (401, 403, 404, 409, 422, 429, 502, 5xx) en message clair pour l'utilisateur.
- **SWR** gère la récupération avec rafraîchissement automatique (15 à 30 s selon l'écran) et conserve les données précédentes pendant un changement de page ou de filtre, ce qui évite les clignotements.
- Les listes utilisent la **pagination, la recherche, le tri et les filtres du serveur** ; rien n'est filtré côté navigateur.
- Un composant générique `CrudPage` produit liste, formulaire de création/édition, suppression avec confirmation, filtres et états pour neuf écrans (projets, équipes, environnements, serveurs, applications, règles d'alerte, utilisateurs, incidents, alertes). Il est piloté par une description (colonnes, champs, filtres). Il valide les champs obligatoires localement, mais **la validation du serveur reste l'autorité** : un 422 est rattaché au champ concerné.
- Chaque écran gère explicitement le **chargement** (squelettes), l'**erreur** (message et bouton « Try again »), le **vide** (explication et action) et le **succès** (notification).
- Le middleware `proxy.ts` redirige vers la connexion toute page demandée sans cookie ; le paramètre `next` est contrôlé (pas de redirection ouverte).
- La navigation et les boutons dépendent du rôle (le lien « Users and roles » n'apparaît que pour un ADMIN ; un VIEWER ne voit aucun bouton d'écriture), **en plus** du contrôle serveur.

## 8.4 Accessibilité et adaptation

Contrôles étiquetés, indicateur de focus visible, navigation clavier, boîtes de dialogue natives `<dialog>` (focus piégé, fermeture par Échap), lien d'évitement, `aria-sort`, `aria-live` pour les notifications, respect de `prefers-reduced-motion`. La mise en page a été contrôlée à 1280 px et à 390 px : barre latérale sur ordinateur, tiroir sur mobile, tableaux défilant horizontalement. Aucun audit d'accessibilité automatisé n'a été exécuté.

\newpage

# 9. Tests et qualité du code

## 9.1 Résultats

| Commande | Contenu | Résultat |
|---|---|---|
| `npm run lint` | oxlint sur les deux applications | 0 alerte |
| `npm run typecheck` | `tsc --noEmit` | 0 erreur |
| `npm test -w apps/api` | 7 suites unitaires | **44 réussis** |
| `npm run test:e2e -w apps/api` | 4 suites d'intégration sur une vraie base PostgreSQL isolée | **53 réussis** |
| `npm test -w apps/web` | 4 suites (Jest + Testing Library) | **42 réussis** |
| `npm run build` | `nest build` et `next build` | succès |

Soit **139 tests automatisés, tous réussis**. La couverture unitaire de l'API n'est que de 21,5 % des instructions, car les services sont vérifiés par la suite e2e, qui n'est pas instrumentée ; aucun pourcentage global n'est donc revendiqué.

## 9.2 Tests d'intégration

Les tests e2e démarrent l'application NestJS réelle contre la base `cloudops_test`. Un garde-fou **refuse de s'exécuter** si le nom de la base ne contient pas « test » : la base de développement ne peut pas être effacée par erreur. Ils couvrent : l'authentification (succès, échecs identiques, révocation, comptes désactivés), une **matrice de permissions** de 16 actions × 3 rôles, l'isolation entre équipes (toutes les tentatives inter-équipes répondent 404), le CRUD avec ses cas d'erreur, la pagination et les filtres, le cycle de vie des incidents, et le moteur d'alertes (pas de doublon sur trois échantillons, résolution automatique, serveur hors ligne avec incident unique).

## 9.3 Contrôles manuels

Sessions de navigateur en ADMIN et en VIEWER (ordinateur et mobile) ; limite de débit constatée en réel ; en-têtes de cookie, CORS et sécurité vérifiés ; installation de production seule (`npm ci --omit=dev`) démarrée par le véritable script d'entrée (migration, seed, service). Un défaut visuel a été trouvé et corrigé (étiquettes d'axe tronquées sur les graphiques). Le détail est dans `docs/TESTING_REPORT.md`.

\newpage

# 10. Docker, intégration continue et déploiement

## 10.1 Ce qui est livré

- `apps/api/Dockerfile` : construction en deux étapes, image d'exécution avec **dépendances de production uniquement**, utilisateur non root, contrôle de santé sur `/api/health/ready`. Le script d'entrée applique `prisma migrate deploy`, lance le seed idempotent si `RUN_SEED=true`, puis démarre l'API.
- `apps/web/Dockerfile` : sortie Next.js `standalone`, utilisateur non root, contrôle de santé.
- `docker-compose.yml` : services `db` (PostgreSQL 17, **volume nommé `pgdata`**, contrôle de santé `pg_isready`, aucun port publié), `api` (attend que la base soit saine), `web` (attend que l'API soit saine). Les variables sensibles sont obligatoires (`${VAR:?message}`) et viennent de `.env`, jamais du dépôt.
- `.github/workflows/ci.yml` : lint, typage, tests unitaires, tests e2e sur un conteneur PostgreSQL, builds, puis construction des deux images et validation du fichier Compose. `deploy.yml` : déploiement manuel par SSH avec des **GitHub Secrets**.

## 10.2 Adresses dans Docker

Le service `api` joint la base par le nom `db` ; le service `web` joint l'API par `API_INTERNAL_URL=http://api:4000`. Ces noms n'existent que dans le réseau Compose, mais comme le navigateur ne parle qu'au service `web` (section 3.1), aucune confusion n'est possible entre adresse interne et adresse publique.

## 10.3 État de la vérification

**Les images n'ont pas été construites ni la pile lancée** : Docker n'est pas installé sur la machine de développement. Ce qui a été vérifié à la place : un dossier propre contenant uniquement les dépendances de production a exécuté le vrai `docker-entrypoint.sh` (migration sur base vide, seed, démarrage) et l'API a répondu (`/api/health/ready`, inscription refusée car `ALLOW_REGISTRATION=false`) ; la sortie `standalone` de Next.js se compile. **Reste à faire** sur une machine équipée de Docker : `docker compose up -d --build`, constater trois services sains, créer une donnée, arrêter puis relancer la pile et constater que la donnée persiste. La procédure, y compris pour un VPS avec HTTPS, est dans `docs/DEPLOYMENT.md`. Le workflow CI n'a jamais été exécuté sur GitHub.

\newpage

# 11. Difficultés rencontrées et solutions

| Difficulté | Cause | Solution |
|---|---|---|
| Jest ne chargeait pas NestJS | NestJS 12 est publié **uniquement en ESM** | Jest en mode ESM (`--experimental-vm-modules`, `ts-jest` ESM, imports en `.js`), `rootDir` explicite pour TypeScript 6 |
| `@nestjs/throttler` échouait sous Jest | Paquet CommonJS qui fait `require()` d'un NestJS ESM | Limiteur de débit écrit pour le projet (fenêtre fixe, compteurs par IP et par e-mail), testé unitairement et en réel |
| Pas de PostgreSQL ni de Docker en local | Machine de développement sans ces outils | Paquet `embedded-postgres` (vrai PostgreSQL 17) piloté par `npm run dev:db`, y compris pour la base de tests |
| Historique illisible si trop de points | 7 jours de mesures toutes les 30 s | Agrégation SQL par intervalles (`date_bin`) avec paramètres liés |
| Alertes dupliquées à chaque cycle | Une alerte créée à chaque dépassement | Une alerte par couple règle/serveur, mise à jour de la valeur, résolution automatique, évaluation sérialisée par serveur |
| Serveur « flaky » produisant des dizaines d'alertes | Indisponibilité aléatoire à chaque cycle | Scénario déterministe : hors ligne les 4 premières minutes de chaque heure |
| Limite de débit commune à tous les utilisateurs | Derrière le proxy Next.js, toutes les requêtes viennent de la même IP | Transmission de `X-Forwarded-For`, option `TRUST_PROXY`, et limite **aussi par e-mail** |
| Étiquettes d'axe tronquées | Marge négative du graphique | Corrigé après inspection visuelle dans un vrai navigateur |

# 12. Limites et perspectives

**Limites assumées**

- Mesures **simulées** uniquement (autorisé) ; aucune collecte réelle.
- Une seule réplique d'API : le limiteur de débit en mémoire et le minuteur de monitoring sont propres au processus. Pour monter en charge, déplacer les compteurs dans Redis et élire un seul exécutant du moteur.
- Pas de WebSocket : l'interface interroge l'API toutes les 15 à 30 s (solution de repli documentée).
- Pas de jeton de rafraîchissement : la session dure 1 h puis l'utilisateur se reconnecte (choix de sécurité plus simple qu'une rotation mal implémentée).
- Docker, Compose, CI et déploiement non exécutés dans l'environnement de développement (section 10.3).
- Pas de test automatisé du navigateur de bout en bout ni d'audit d'accessibilité outillé.

**Perspectives** : adaptateur de métriques réelles (agent ou Prometheus), WebSocket pour les alertes, notifications par e-mail ou webhook, rôle personnalisé par projet, journal d'audit consultable, déploiement sur un VPS avec HTTPS et sauvegardes planifiées.

# 13. Conclusion

CloudOps Manager répond au cahier des charges : 14 entités reliées, 68 endpoints documentés, trois rôles avec une autorisation appliquée côté serveur et vérifiée par des tests (y compris l'isolation entre équipes), un monitoring simulé qui alimente de vraies alertes et de vrais incidents, une interface complète intégrée à l'API, 139 tests automatisés réussis et une documentation générée à partir du code. Les principaux choix d'architecture — proxy Next.js avec cookie `httpOnly`, périmètre par projet écrit une seule fois, jeton révocable par `tokenVersion`, simulation déterministe — sont expliqués et défendables. Le point à finaliser avant la soutenance est la **vérification de la pile Docker et le déploiement** sur une machine équipée, indiqués honnêtement comme non réalisés ici.

# 14. Annexes

## Annexe A - Commandes principales

```bash
npm install && cp .env.example .env
npm run dev:db        # PostgreSQL local (sans Docker)
npm run db:migrate && npm run db:seed
npm run dev:api       # http://localhost:4000/api/docs
npm run dev:web       # http://localhost:3000
npm run lint && npm run typecheck && npm test && npm run test:e2e && npm run build
docker compose up -d --build     # à vérifier sur une machine avec Docker
```

## Annexe B - Comptes de démonstration

| Compte | Rôle | Périmètre |
|---|---|---|
| administrateur (`ADMIN_EMAIL`) | ADMIN | tout |
| `devops@cloudops.local` | DEVOPS | E-Commerce Platform |
| `sara.devops@cloudops.local` | DEVOPS | E-Commerce Platform, Internal Analytics |
| `viewer@cloudops.local` | VIEWER | E-Commerce Platform |
| `omar.viewer@cloudops.local` | VIEWER | Internal Analytics, Legacy Portal |

Les mots de passe sont ceux définis dans `.env` (`ADMIN_PASSWORD`, `DEMO_PASSWORD`).

## Annexe C - Groupes d'endpoints

| Groupe | Exemples |
|---|---|
| Auth | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Users | `GET/POST /api/users`, `PATCH /api/users/me`, `POST /api/users/me/password` |
| Teams / Projects | `GET/POST /api/teams`, `POST /api/teams/{id}/members`, `GET/POST /api/projects`, `POST /api/projects/{id}/assignments` |
| Environments / Servers / Applications | CRUD complet avec filtres |
| Monitoring | `GET /api/monitoring/overview`, `GET /api/monitoring/servers/{id}/metrics`, `POST /api/monitoring/servers/{id}/sample` |
| Alert rules / Alerts | CRUD des règles, `POST /api/alerts/{id}/acknowledge`, `POST /api/alerts/{id}/resolve` |
| Incidents | `POST /api/incidents/{id}/status`, `POST /api/incidents/{id}/comments` |
| Dashboard / Health | `GET /api/dashboard/summary`, `/trends`, `/fleet`, `/activity`, `GET /api/health/ready` |

La liste exhaustive, avec les rôles autorisés, est dans `docs/API_ENDPOINTS.md`.
