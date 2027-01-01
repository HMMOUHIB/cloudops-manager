# Support de soutenance : CloudOps Manager

Format : **5 min de présentation, 10 min de démonstration, 5 min de questions** (20 min). Projet réalisé individuellement : le candidat présente seul l'ensemble.

## 0. Avant de commencer (à faire 10 minutes avant)

- [ ] `npm run dev:db` (ou `docker compose up -d` si Docker est vérifié sur la machine de soutenance), puis `npm run db:seed`.
- [ ] API et web lancés ; ouvrir `http://localhost:3000`, `http://localhost:4000/api/docs`, un terminal dans le dépôt.
- [ ] Deux sessions de navigateur : une **fenêtre normale** (admin) et une **fenêtre privée** (viewer).
- [ ] Mots de passe à portée de main (ceux de `.env`).
- [ ] Vérifier qu'un serveur du scénario `DOWN` apparaît hors ligne et que le tableau de bord affiche des données (attendre 30 s après le démarrage).
- [ ] Plan B : captures d'écran prises la veille depuis l'application en marche (aucune capture n'est fournie dans le dépôt).

## 1. Présentation (5 minutes)

| Min | Diapositive | Message à dire |
|---|---|---|
| 0:00 | **Titre et problème** | « Une entreprise a des serveurs et des applications partout. CloudOps Manager centralise projets, serveurs, supervision, alertes et incidents. Projet réalisé seul avec NestJS, Next.js et PostgreSQL. » |
| 0:45 | **Ce que fait l'application** | Les 8 modules : authentification, projets, serveurs, applications, monitoring, alertes, dashboard, déploiement. Chiffres : 14 entités, 68 endpoints, 3 rôles, 163 tests. |
| 1:30 | **Architecture** | Schéma de `ARCHITECTURE_ET_UML.md` : navigateur → Next.js (proxy + cookie `httpOnly`) → API NestJS → PostgreSQL. Dire pourquoi : jeton hors de portée du JavaScript, pas de CORS, adresse Docker interne masquée. |
| 2:15 | **Modèle de données** | Diagramme ER : la chaîne Projet → Environnement → Serveur → Application/Mesure/Alerte ; tables de liaison ; rien n'est dupliqué. |
| 3:00 | **Sécurité** | JWT révocable (`tokenVersion`), 3 rôles par guards, **périmètre par projet** : une ressource d'une autre équipe répond 404. Limite de débit. Le front n'est pas la barrière. |
| 3:45 | **Monitoring simulé, honnêtement** | Données **simulées** et étiquetées ; générateur déterministe ; une alerte par couple règle/serveur ; alerte critique → incident. Fournisseur remplaçable par un agent réel. |
| 4:30 | **Ce qui reste / limites** | Déployé en ligne (Vercel, Render, Aiven) et testé sur AWS le 1er janvier 2027. Limites : mesures simulées ; une seule réplique d'API ; pas de WebSocket. Transition : « Je vous montre le fonctionnement. » |

## 2. Démonstration (10 minutes)

| Min | Action | Ce qu'on doit voir | À dire |
|---|---|---|---|
| 0:00 | Connexion **admin** | Redirection vers le tableau de bord | « La session est un cookie `httpOnly`, pas du `localStorage`. » |
| 0:45 | Tableau de bord : compteurs, **frise de disponibilité**, graphique CPU/mémoire, incidents récents | Serveur hors ligne en rouge, `ecom-web-02` en avertissement | « Chaque chiffre vient de l'API ; période et projet filtrables ; rafraîchi toutes les 15 s. Données simulées, indiqué en haut. » |
| 2:00 | Page **Servers** : recherche, filtre fournisseur, tri, pagination ; créer un serveur (laisser un champ vide, puis une IP invalide) | Erreurs de validation rattachées aux champs | « Validation locale pour le confort, mais l'autorité est le serveur (422). » |
| 3:30 | Ouvrir **un serveur sain** (par exemple `analytics-etl-01`) : lecture des mesures, graphiques, applications | Valeurs actuelles, historique 6 h | |
| 4:00 | **Scénario d'alerte en direct** : sur ce serveur, « Simulated scenario » → **Down**, puis **Take a sample now** | Statut → Offline ; alerte critique « Server unreachable » ; incident ouvert automatiquement | « Le moteur évalue les règles ; une seule alerte même si j'échantillonne plusieurs fois. » |
| 5:30 | Page **Alerts** : acquitter l'alerte. Puis l'**incident** : *Start investigating*, ajouter un commentaire, *Mark as resolved* | Chronologie complète ; une transition interdite n'est pas proposée | « Le cycle de vie est contrôlé côté serveur : le tenter par l'API répond 409. » |
| 7:00 | Remettre le scénario sur **Normal** + un échantillon | Alerte résolue automatiquement, serveur Healthy | |
| 7:30 | **Fenêtre privée, compte viewer** : tableau de bord (5 serveurs au lieu de 9), page Servers (aucun bouton d'écriture), URL `/users` | Page « Access denied » ; périmètre réduit | « Les boutons sont masqués, mais surtout l'API refuse. » |
| 8:30 | **Swagger** `/api/docs` : *Authorize* avec le jeton viewer, `POST /api/servers` | Réponse **403** ; puis `GET /api/servers/{id d'un serveur d'une autre équipe}` → **404** | « 404 et non 403 : on ne révèle pas l'existence. » |
| 9:15 | Terminal : `npm run test:e2e -w apps/api` | 53 tests réussis en environ 15 s | « Base isolée de test, garde-fou sur le nom de la base. » |
| 9:45 | Conclusion (10 s) | | « L'application est en ligne, et le même code a tourné sur AWS avec deux serveurs. » |

**Si quelque chose échoue** : relancer `npm run db:seed` n'écrase rien ; si l'API ne répond pas, `Failed to load` → vérifier le port 4000 ; en dernier recours, montrer les captures de secours et les tests.

## 3. Modification technique en direct (à anticiper)

Le professeur peut demander une modification simple à chaque membre. Pistes préparées, du plus simple au plus long :

| Demande possible | Où | Quoi faire |
|---|---|---|
| Changer le nombre de lignes par page | `apps/web/src/components/crud-page.tsx` | `limit: 15` dans `withQuery(...)` |
| Changer l'intervalle de simulation | `.env` | `MONITORING_INTERVAL_SECONDS=10`, redémarrer l'API |
| Changer le seuil d'une règle | Interface « Alert rules » (ou `seed.ts` pour le défaut) | Modifier le seuil, prendre un échantillon |
| Modifier le message d'une alerte | `apps/api/src/monitoring/alert-logic.ts` (`alertMessage`) | Changer le texte, relancer |
| Ajouter un fournisseur cloud | `prisma/schema.prisma` (enum `CloudProvider`) + `apps/web/src/lib/options.ts` | Ajouter la valeur, `npx prisma migrate dev`, ajouter l'option |
| Rendre un champ obligatoire | DTO (`apps/api/src/<module>/dto/*.dto.ts`) | Retirer `@IsOptional()` |
| Autoriser VIEWER à acquitter les alertes | `apps/api/src/alerts/alerts.controller.ts` | Ajouter `'VIEWER'` dans `@Roles(...)` (puis montrer le test de permissions qui échoue : il faut le mettre à jour) |
| Nouveau filtre sur la liste des serveurs | `servers/dto/server.dto.ts`, `servers.service.ts`, `servers/page.tsx` | Ajouter le paramètre, la clause `where`, le `filters` |

## 4. Préparation aux questions (5 minutes)

**Pourquoi un proxy Next.js et un cookie plutôt qu'un jeton en `localStorage` ?**
Le `localStorage` est lisible par n'importe quel script de la page (XSS). Le cookie `httpOnly` ne l'est pas. Le proxy supprime aussi le CORS et masque l'adresse interne de l'API.

**Comment garantissez-vous qu'un utilisateur ne voit pas les données d'une autre équipe ?**
`AccessService` construit un filtre Prisma à partir de la chaîne Projet → Environnement → Serveur → … appliqué à chaque requête. Les tests e2e tentent lecture, modification, suppression et création inter-équipes : toujours 404.

**Un JWT n'est pas révocable : comment gérez-vous la déconnexion ?**
Le jeton contient `tokenVersion`. À chaque requête, la stratégie relit l'utilisateur en base et compare. La déconnexion, le changement de mot de passe, de rôle ou la désactivation incrémentent la version : tous les anciens jetons deviennent invalides.

**Pourquoi 404 et non 403 hors périmètre ?**
Un 403 confirme que la ressource existe. Le 404 ne révèle rien.

**Les mesures sont-elles réelles ?**
Non, elles sont simulées (autorisé par le cahier des charges) et étiquetées comme telles partout. Le générateur est déterministe, et `MetricsProvider` est une abstraction : il suffit d'écrire une autre implémentation pour une source réelle.

**Comment évitez-vous de créer une alerte à chaque cycle ?**
Une seule alerte active par couple (règle, serveur) : tant que le seuil est dépassé, on met à jour sa valeur ; au retour à la normale, elle est résolue automatiquement. Testé avec trois échantillons consécutifs.

**Pourquoi avoir écrit votre propre limiteur de débit ?**
Le paquet `@nestjs/throttler` est en CommonJS et ne se charge pas sous Jest avec NestJS 12, qui est uniquement ESM. Le limiteur maison (fenêtre fixe, par IP et par e-mail) est testé ; sa limite est de supposer une seule réplique de l'API.

**Que se passe-t-il si deux personnes modifient la même ressource ?**
Dernier écrit gagne (pas de verrouillage optimiste). C'est une limite connue ; la solution serait un champ de version ou `updatedAt` comparé à la mise à jour.

**Comment avez-vous testé ?**
163 tests : 44 unitaires et 53 d'intégration sur une vraie base PostgreSQL isolée pour l'API, 66 pour l'interface. Matrice de 16 actions × 3 rôles. Le détail et les limites (couverture unitaire 21,5 %, e2e non instrumentés) sont dans `TESTING_REPORT.md`.

**Docker fonctionne-t-il ?**
Oui pour les images : l'API et le web ont été construits avec les Dockerfiles du dépôt et ont tourné dans des conteneurs sur deux serveurs EC2. La pile Compose complète n'a pas encore été lancée de bout en bout. *(Ne pas affirmer le contraire.)*

**Qu'avez-vous testé sur AWS ?**
Deux serveurs dans deux zones, derrière un load balancer. J'ai supprimé un serveur : l'Auto Scaling en a lancé un autre, et le site répondait après le remplacement. Je n'ai pas mesuré l'absence totale de coupure pendant ces trois minutes.

**Avez-vous utilisé une IA ?**
Oui, Claude, comme assistant de développement. Les commits concernés portent son nom. Je peux expliquer et modifier le code présenté.

**Comment migreriez-vous vers de vraies métriques ?**
Implémenter `MetricsProvider` avec un agent ou l'API Prometheus, le fournir à la place du simulateur ; stocker `source` différente ; le reste (alertes, graphiques) ne change pas.

**Qu'est-ce qui limiterait le passage à l'échelle ?**
Compteurs de débit et minuteur en mémoire (une seule réplique), croissance de la table `Metric` (purge par rétention déjà en place, partitionnement possible), absence de WebSocket.
