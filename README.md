# CloudOps Manager

Plateforme de gestion d'infrastructure cloud : équipes, projets, environnements, serveurs,
applications, monitoring, alertes et incidents.

## Fonctionnalités

- **Authentification** : connexion par JWT, inscription, trois rôles (`ADMIN`, `DEVOPS`, `VIEWER`)
- **Projets et équipes** : membres, projets affectés, environnements
- **Serveurs et applications** : recherche, filtres, pagination
- **Monitoring** : CPU, mémoire et disponibilité mesurés toutes les 30 secondes (valeurs **simulées**), historique et courbes
- **Alertes** : seuils configurables, ouverture et fermeture automatiques
- **Incidents** : une alerte critique ouvre un incident, ou rejoint celui du serveur
- **Dashboard** : chaque serveur en 3D selon son état, chiffres clés, mesures du serveur choisi
- **Utilisateurs** : un `ADMIN` consulte les comptes et en crée avec le rôle voulu

## Captures

| Accueil | Dashboard |
| --- | --- |
| ![Page d'accueil](docs/landing.jpg) | ![Dashboard avec les serveurs en 3D](docs/dashboard.jpg) |

| Un serveur | Alertes |
| --- | --- |
| ![Mesures d'un serveur](docs/serveur.jpg) | ![Alertes et règles](docs/alerts.jpg) |

## Technologies

| Partie | Technologies |
| --- | --- |
| API | NestJS, TypeORM, PostgreSQL, Swagger |
| Web | Next.js (App Router), TypeScript, Tailwind CSS, SWR, Recharts, three.js |
| DevOps | Docker, Docker Compose, GitHub Actions |
| Tests | Jest, Supertest |

## Architecture

```mermaid
flowchart LR
  U[Navigateur] -->|cookie httpOnly| W[Next.js :3000]
  W -->|JWT| A[API NestJS :4000]
  A --> D[(PostgreSQL)]
  S[Simulateur, toutes les 30 s] --> A
```

Le navigateur ne parle qu'à Next.js. Le JWT reste dans un cookie `httpOnly`, illisible par le JavaScript
de la page, et Next.js l'ajoute à chaque requête vers l'API.

## Modèle de données

```mermaid
erDiagram
  USER }o--o{ TEAM : "membre de"
  TEAM }o--o{ PROJECT : "affectée à"
  PROJECT ||--o{ ENVIRONMENT : contient
  ENVIRONMENT ||--o{ SERVER : contient
  SERVER ||--o{ APPLICATION : héberge
  SERVER ||--o{ METRIC : mesure
  SERVER ||--o{ ALERT : déclenche
  ALERT_RULE ||--o{ ALERT : définit
  SERVER ||--o{ INCIDENT : subit
  INCIDENT |o--o{ ALERT : regroupe
```

## Lancer le projet avec Docker

```bash
cp .env.example .env    # puis changer les mots de passe et JWT_SECRET
docker compose --profile app up -d --build
```

| Service | Adresse |
| --- | --- |
| Application | http://localhost:3000 |
| Swagger | http://localhost:4000/api/docs |

Au premier démarrage, si la base ne contient aucun utilisateur, l'API crée l'administrateur défini par
`ADMIN_EMAIL` et `ADMIN_PASSWORD`. Les données restent dans le volume `postgres_data`.

Arrêter : `docker compose --profile app down`

## Développer

```bash
docker compose up -d                          # base de données seule
cd api && npm install && npm run start:dev    # API
cd web && npm install && npm run dev          # interface, dans un autre terminal
```

## Tests

```bash
cd api
npm test            # tests unitaires
npm run test:e2e    # tests d'intégration, la base doit être démarrée
```

GitHub Actions lance le lint, les builds et les tests à chaque pull request.

## Rôles

| Action | ADMIN | DEVOPS | VIEWER |
| --- | :---: | :---: | :---: |
| Consulter | oui | oui | oui |
| Environnements, serveurs, applications, règles, incidents | oui | oui | non |
| Projets, équipes, utilisateurs | oui | non | non |

Un compte créé par inscription est toujours `VIEWER`.

## Limites connues

- Les mesures sont simulées : aucune machine réelle n'est surveillée.
- Le schéma de la base est créé par `synchronize` de TypeORM. En production, il faudrait des migrations.
- Le JWT expire après une heure, sans refresh token.

## Auteur

Mouhib Hamzaoui, ING-4-J-CIM-A, TEK-UP. Développé avec l'assistance de Claude (Anthropic).
