# Architecture, UML et modèle de données

> Les diagrammes sont écrits en [Mermaid](https://mermaid.js.org/) : ils s'affichent directement sur GitHub et dans VS Code (extension Markdown Preview Mermaid). Les noms de code (entités, routes, rôles) sont conservés en anglais.

## 1. Besoins

**Contexte.** Une entreprise veut centraliser la gestion de ses projets, serveurs et applications cloud, visualiser des indicateurs de supervision et traiter des alertes (cahier des charges du projet CloudOps Manager).

**Exigences fonctionnelles retenues**

| Module | Besoin |
|---|---|
| Authentification | Connexion par e-mail et mot de passe, jeton JWT, trois rôles (ADMIN, DEVOPS, VIEWER), profil utilisateur |
| Projets | CRUD, équipes, affectations, environnements, filtres |
| Serveurs | CRUD de VPS/VM : fournisseur, région, CPU, RAM, stockage, IP, statut |
| Applications | Applications rattachées à un serveur : version, environnement (déduit du serveur), statut |
| Monitoring | Mesures CPU/RAM/stockage, historique, disponibilité, graphiques, mise à jour périodique (données **simulées**) |
| Alertes | Seuils configurables, gravité, historique, incidents avec cycle de vie |
| Dashboard | Compteurs, indicateurs, graphiques, filtres par projet et période |
| Déploiement | Dockerfiles, Compose, variables d'environnement, base persistante |

**Exigences non fonctionnelles** : sécurité côté serveur (le front n'est jamais la barrière), validation des entrées, pagination, documentation Swagger, tests automatisés, reproductibilité (migrations, seed).

## 2. Architecture

```mermaid
flowchart LR
  subgraph Navigateur
    UI[Pages Next.js<br/>React + SWR + Recharts]
  end
  subgraph "Conteneur web (Next.js)"
    PROXY["/api/proxy/*<br/>route handler"]
    AUTHR["/api/auth/login, /logout<br/>cookie httpOnly"]
  end
  subgraph "Conteneur api (NestJS)"
    GUARDS[RateLimit → JwtAuthGuard → RolesGuard]
    MODS[Modules métier<br/>projects, servers, alerts...]
    ACCESS[AccessService<br/>périmètre par projet]
    ENGINE[MonitoringEngine<br/>1 timer, 30 s]
    SIM[SimulatedMetricsProvider]
    EVAL[AlertEvaluator]
  end
  DB[(PostgreSQL 17<br/>volume pgdata)]

  UI -->|"fetch même origine"| PROXY
  UI --> AUTHR
  PROXY -->|"Authorization: Bearer"| GUARDS
  AUTHR --> GUARDS
  GUARDS --> MODS --> ACCESS --> DB
  ENGINE --> SIM
  ENGINE --> EVAL --> DB
  SIM -.->|"remplaçable par un agent réel"| ENGINE
```

**Points clés**

- Le navigateur ne parle **qu'à Next.js**. Le JWT est stocké dans un cookie `httpOnly` : un script de la page ne peut pas le lire. Les route handlers ajoutent l'en-tête `Authorization` et relaient vers l'API avec l'adresse interne (`http://api:4000` sous Docker). Cela supprime aussi le problème « nom d'hôte Docker interne ≠ adresse du navigateur ».
- L'API NestJS est la **seule barrière de sécurité** : limitation de débit, authentification, rôle, puis filtrage de chaque requête par le périmètre de l'utilisateur.
- Un **unique** timer simule un échantillon de mesure par serveur, évalue les règles d'alerte et met à jour le statut du serveur.

### Chaîne de propriété (autorisation par ressource)

```mermaid
flowchart LR
  T[Team] -->|membres| P[Project]
  A[ProjectAssignment<br/>affectation directe] --> P
  P --> E[Environment]
  E --> S[Server]
  S --> AP[Application]
  S --> M[Metric]
  S --> AL[Alert]
  P --> R[AlertRule]
  P --> I[Incident]
```

Un utilisateur non ADMIN voit un projet s'il y est affecté **ou** s'il appartient à l'équipe propriétaire. Tout le reste en découle (environnement, serveur, application, métriques, alertes, incidents). La règle est écrite une seule fois (`AccessService`) et appliquée à chaque requête ; une ressource hors périmètre répond **404** (on ne révèle pas son existence), ce qui empêche les accès par identifiants devinés (IDOR).

## 3. Cas d'utilisation

```mermaid
flowchart LR
  V((Viewer))
  D((DevOps))
  A((Admin))
  subgraph CloudOps Manager
    UC1[Se connecter / se déconnecter]
    UC2[Consulter dashboard, serveurs,<br/>applications, métriques]
    UC3[Consulter alertes et incidents]
    UC4[Gérer environnements, serveurs,<br/>applications]
    UC5[Configurer les règles d'alerte]
    UC6[Acquitter / résoudre une alerte]
    UC7[Traiter un incident<br/>statut, commentaire, assignation]
    UC8[Gérer projets, équipes, affectations]
    UC9[Gérer utilisateurs et rôles]
    UC10[Modifier son profil et son mot de passe]
  end
  V --> UC1 & UC2 & UC3 & UC10
  D --> UC1 & UC2 & UC3 & UC10 & UC4 & UC5 & UC6 & UC7
  A --> UC1 & UC2 & UC3 & UC10 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9
```

DEVOPS et ADMIN héritent des capacités de lecture du VIEWER ; DEVOPS n'administre ni les utilisateurs, ni les équipes, ni les projets.

## 4. Diagramme de classes (domaine)

```mermaid
classDiagram
  class User {
    +uuid id
    +string email
    +string name
    +Role role
    +bool isActive
    +int tokenVersion
  }
  class Team {
    +uuid id
    +string name
    +string description
  }
  class TeamMembership {
    +TeamRole role
    +datetime joinedAt
  }
  class Project {
    +uuid id
    +string name
    +ProjectStatus status
  }
  class ProjectAssignment {
    +datetime assignedAt
  }
  class Environment {
    +uuid id
    +string name
    +EnvironmentType type
  }
  class Server {
    +uuid id
    +string name
    +CloudProvider provider
    +string region
    +int cpuCores
    +int ramMb
    +int storageGb
    +string ipAddress
    +ServerStatus status
    +SimulationProfile simulationProfile
  }
  class Application {
    +uuid id
    +string name
    +string version
    +ApplicationStatus status
    +int port
  }
  class Metric {
    +int id
    +float cpuUsage
    +float memoryUsage
    +float storageUsage
    +bool isAvailable
    +int responseTimeMs
    +string source
    +datetime recordedAt
  }
  class AlertRule {
    +uuid id
    +string name
    +AlertMetric metric
    +Comparison comparison
    +float threshold
    +Severity severity
    +bool enabled
  }
  class Alert {
    +uuid id
    +Severity severity
    +AlertStatus status
    +string message
    +float value
    +datetime triggeredAt
  }
  class Incident {
    +uuid id
    +string title
    +Severity severity
    +IncidentStatus status
    +datetime startedAt
    +datetime resolvedAt
  }
  class IncidentEvent {
    +IncidentEventType type
    +string message
    +datetime createdAt
  }
  class ActivityLog {
    +string action
    +string summary
    +datetime createdAt
  }

  User "1" --> "*" TeamMembership
  Team "1" --> "*" TeamMembership
  Team "0..1" --> "*" Project : possède
  User "1" --> "*" ProjectAssignment
  Project "1" --> "*" ProjectAssignment
  Project "1" --> "*" Environment
  Environment "1" --> "*" Server
  Server "1" --> "*" Application
  Server "1" --> "*" Metric
  Project "1" --> "*" AlertRule
  Server "0..1" --> "*" AlertRule : cible optionnelle
  AlertRule "1" --> "*" Alert
  Server "1" --> "*" Alert
  Incident "0..1" --> "*" Alert : regroupe
  Project "1" --> "*" Incident
  Server "0..1" --> "*" Incident
  Incident "1" --> "*" IncidentEvent
  User "0..1" --> "*" Incident : rapporteur / assigné
  User "0..1" --> "*" ActivityLog
```

## 5. Modèle de données (ER)

```mermaid
erDiagram
  User ||--o{ TeamMembership : "appartient"
  Team ||--o{ TeamMembership : "contient"
  Team |o--o{ Project : "possède"
  User ||--o{ ProjectAssignment : "est affecté"
  Project ||--o{ ProjectAssignment : "a"
  User |o--o{ Project : "crée"
  Project ||--o{ Environment : "contient"
  Environment ||--o{ Server : "héberge"
  Server ||--o{ Application : "exécute"
  Server ||--o{ Metric : "produit"
  Project ||--o{ AlertRule : "définit"
  Server |o--o{ AlertRule : "cible"
  AlertRule ||--o{ Alert : "déclenche"
  Server ||--o{ Alert : "concerne"
  User |o--o{ Alert : "acquitte"
  Incident |o--o{ Alert : "regroupe"
  Project ||--o{ Incident : "a"
  Server |o--o{ Incident : "touche"
  User |o--o{ Incident : "rapporte / assigné"
  Incident ||--o{ IncidentEvent : "historique"
  User |o--o{ IncidentEvent : "auteur"
  User |o--o{ ActivityLog : "acteur"

  User {
    uuid id PK "email unique, passwordHash, role, isActive, tokenVersion"
  }
  Team {
    uuid id PK "name unique"
  }
  TeamMembership {
    uuid id PK "unique(teamId, userId)"
  }
  Project {
    uuid id PK "name unique, status, teamId FK null"
  }
  ProjectAssignment {
    uuid id PK "unique(projectId, userId)"
  }
  Environment {
    uuid id PK "unique(projectId, name), type"
  }
  Server {
    uuid id PK "unique(environmentId, name), status, simulationProfile"
  }
  Application {
    uuid id PK "unique(serverId, name), version, status"
  }
  Metric {
    int id PK "index(serverId, recordedAt desc)"
  }
  AlertRule {
    uuid id PK "projectId FK, serverId FK null, metric, threshold"
  }
  Alert {
    uuid id PK "index(ruleId, serverId, status)"
  }
  Incident {
    uuid id PK "index(projectId, status)"
  }
  IncidentEvent {
    uuid id PK "index(incidentId, createdAt)"
  }
  ActivityLog {
    uuid id PK "index(createdAt desc)"
  }
```

**Choix de conception**

- **14 entités** liées par des clés étrangères ; suppression en cascade le long de la chaîne Projet → Environnement → Serveur → Application/Métrique/Alerte, `SET NULL` pour les liens facultatifs (équipe d'un projet, auteur d'un événement).
- **Contraintes d'unicité** : e-mail, nom d'équipe/projet, `(projet, nom d'environnement)`, `(environnement, nom de serveur)`, `(serveur, nom d'application)`, `(équipe, utilisateur)`, `(projet, utilisateur)`.
- **Index** pour la pagination et les requêtes chaudes : `Metric(serverId, recordedAt DESC)`, `Alert(status, severity)`, `Alert(ruleId, serverId, status)`, `Incident(status, startedAt DESC)`.
- **Types** : pourcentages et seuils en `Float` (valeurs simulées 0–100), tailles en entiers (Mo, Go), énumérations PostgreSQL pour tous les états (rôles, statuts, gravités).
- **Mot de passe** : seul le hachage bcrypt est stocké. `tokenVersion` permet de révoquer tous les jetons d'un compte (déconnexion, changement de mot de passe ou de rôle).
- **Pas de duplication** : l'environnement d'une application et le projet d'un serveur sont **déduits** de la chaîne de relations, jamais recopiés.
- `Metric.source` vaut `SIMULATED` : les données sont étiquetées honnêtement ; `Server.simulationProfile` ne sert qu'à la simulation (scénarios de démonstration).

## 6. Diagrammes de séquence

### 6.1 Connexion

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant B as Navigateur
  participant W as Next.js (/api/auth/login)
  participant A as API NestJS
  participant D as PostgreSQL
  U->>B: e-mail + mot de passe
  B->>W: POST /api/auth/login
  W->>A: POST /api/auth/login (limite: 10/min par IP et par e-mail)
  A->>D: SELECT user WHERE email
  A->>A: bcrypt.compare (toujours exécuté, même si l'e-mail est inconnu)
  alt identifiants valides et compte actif
    A-->>W: 200 {accessToken, expiresIn, user}
    W-->>B: 200 {user} + Set-Cookie cloudops_token (HttpOnly, SameSite=Lax)
    B->>B: redirection vers la page demandée
  else échec
    A-->>W: 401 "Invalid email or password"
    W-->>B: 401 (message identique dans tous les cas d'échec)
  end
  Note over B,A: Requêtes suivantes - /api/proxy/* ajoute le Bearer, puis JwtStrategy relit l'utilisateur en base et compare tokenVersion
```

### 6.2 Flux opérationnel : seuil dépassé → alerte → incident

```mermaid
sequenceDiagram
  participant T as MonitoringEngine (30 s)
  participant S as MetricsProvider (simulé)
  participant M as MonitoringService
  participant E as AlertEvaluator
  participant D as PostgreSQL
  actor O as DevOps
  participant UI as Interface
  T->>M: collectAll()
  loop chaque serveur (hors MAINTENANCE)
    M->>S: sample(serveur, maintenant)
    S-->>M: cpu, mémoire, stockage, disponibilité
    M->>D: INSERT Metric
    M->>E: evaluate(serveur, mesure)
    E->>D: règles actives (projet ou serveur)
    alt seuil dépassé et aucune alerte ouverte pour (règle, serveur)
      E->>D: INSERT Alert (OPEN)
      opt gravité CRITICAL
        E->>D: créer ou rattacher un Incident (OPEN) + IncidentEvent
      end
    else seuil dépassé, alerte déjà ouverte
      E->>D: UPDATE Alert.value (pas de doublon)
    else retour à la normale
      E->>D: Alert → RESOLVED (résolution automatique)
    end
    E-->>M: statut dérivé (HEALTHY / WARNING / CRITICAL / OFFLINE)
    M->>D: UPDATE Server.status
  end
  UI->>D: (via API) dashboard, alertes, incidents — rafraîchis toutes les 15 s
  O->>UI: Acquitter l'alerte, démarrer l'investigation
  UI->>D: POST /alerts/:id/acknowledge, POST /incidents/:id/status
```

## 7. Cycle de vie d'un incident

```mermaid
stateDiagram-v2
  [*] --> OPEN
  OPEN --> INVESTIGATING
  OPEN --> RESOLVED
  INVESTIGATING --> OPEN : réouverture
  INVESTIGATING --> RESOLVED
  RESOLVED --> INVESTIGATING : régression
  RESOLVED --> CLOSED
  CLOSED --> [*]
```

Toute transition non listée répond **409** (testée). Chaque changement ajoute un `IncidentEvent` (historique).

Cycle d'une alerte : `OPEN → ACKNOWLEDGED → RESOLVED`, ou `OPEN → RESOLVED` (manuel ou automatique au retour à la normale).

## 8. Matrice des permissions

| Capacité | ADMIN | DEVOPS | VIEWER |
|---|---|---|---|
| Utilisateurs et rôles (CRUD) | oui | non | non |
| Équipes, projets, affectations (écriture) | oui | non | non |
| Équipes, projets (lecture) | tout | son périmètre | son périmètre |
| Environnements, serveurs, applications (écriture) | oui | son périmètre | non |
| Règles d'alerte (écriture) | oui | son périmètre | non |
| Échantillon manuel, acquitter/résoudre une alerte | oui | son périmètre | non |
| Incidents : créer, modifier, statut, commentaire | oui | son périmètre | non |
| Dashboard, métriques, alertes, incidents (lecture) | tout | son périmètre | son périmètre |
| Profil personnel (nom, mot de passe) | oui | oui | oui |

Règles supplémentaires : on ne peut pas modifier son propre rôle ni se supprimer ; le dernier administrateur actif est protégé ; l'auto-inscription ne crée jamais qu'un VIEWER (et peut être désactivée) ; le rôle n'est modifiable que par un ADMIN (jamais par la route de profil, qui rejette le champ).

## 9. Décisions techniques justifiées

| Décision | Raison |
|---|---|
| Monorepo npm workspaces (`apps/api`, `apps/web`) | Un seul dépôt, un seul `package-lock`, scripts racine communs |
| Prisma + PostgreSQL | Schéma typé, migrations versionnées, relations explicites |
| JWT sans état + `tokenVersion` | Simplicité d'un jeton signé, mais déconnexion et changement de rôle **immédiatement** effectifs |
| Guards globaux (débit → JWT → rôle) | La sécurité est le comportement par défaut ; une route publique doit être marquée explicitement (`@Public`) |
| Périmètre par projet dans `AccessService` | Une seule règle d'autorisation par ressource, testable, appliquée aux listes comme aux détails |
| Réponse 404 hors périmètre | Ne révèle pas l'existence des ressources d'un autre tenant |
| Proxy Next.js + cookie `httpOnly` | Jeton hors de portée du JavaScript de la page, pas de CORS, adresse interne Docker masquée |
| Simulation déterministe (PRNG à graine = identifiant serveur + tick) | Démos et tests reproductibles ; scénarios (`HIGH_CPU`, `DOWN`...) pour montrer les alertes à la demande |
| `MetricsProvider` abstrait | Brancher plus tard un agent ou Prometheus sans toucher au reste |
| Une alerte par couple (règle, serveur) | Évite des milliers de doublons par cycle ; résolution automatique au retour à la normale |
| Limiteur de débit maison en mémoire | `@nestjs/throttler` (CommonJS) ne se charge pas sous Jest avec NestJS 12 (ESM) ; limite : une seule réplique d'API |
| Jest en mode ESM | Exigé par le cahier des charges ; NestJS 12 est uniquement ESM |
