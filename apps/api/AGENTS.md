# apps/api — consignes pour les agents

Vue d'ensemble du dépôt : [`docs/cartographie.md`](../../docs/cartographie.md).

## Rôle

API NestJS d'ETAPE : connexion FranceConnect et comptes locaux (via Keycloak), sessions, base applicative. **Seul composant à détenir des secrets.** Appelée par le site et, demain, par le front-office et le back-office.

## Ici / ailleurs

- Ici : les modules métier (dossier, etc.), l'authentification, l'accès à `app-db` par Prisma.
- Ailleurs : le contrat d'une route (méthode, chemin, schémas zod) → `packages/api-contract`, **avant** le contrôleur ; les écrans de connexion → `apps/keycloak-theme` ; un client OIDC ou une URI de redirection → `keycloak/realms/etape-realm.json`.

## Lancer et vérifier

NestJS 12 (ESM), Prisma 7 + `@prisma/adapter-pg`, PostgreSQL. Port **3002**, préfixe global `/api`.

```bash
docker compose up -d                       # app-db, Keycloak et keycloak-db
cp .env.example .env
pnpm --filter @etape/api run db:migrate  # à rejouer après chaque migration
pnpm run dev --filter=@etape/api
pnpm --filter @etape/api run test        # Vitest, bloquant en CI
pnpm --filter @etape/api run typecheck
```

`app-db` est la seule base que l'API touche. `keycloak-db` appartient à Keycloak : ne jamais y écrire.

## Où vivent les choses

- `src/main.ts` — bootstrap (CORS limité à `FRONT_BASE_URL`, `trust proxy`, helmet) ; `src/app.module.ts`.
- `src/config/env.ts` — schéma zod des variables d'environnement.
- `src/database/` — `PrismaService` (module global).
- `src/auth/` — les 4 routes `GET /api/auth/login|callback|logout|session`, OIDC, `session/` (chiffrement du cookie, garde, repository). **Code de référence de l'API**, tests à côté du code (`*.test.ts`).
- `src/account/` — `AccountService`.
- `prisma/schema.prisma` — modèles `Account`, `Session` et `Dossier`, la copie du référentiel ROME (`MetierRome`, `AppellationRome`, `VersionRome`), celle des répertoires RNCP et RS (`Certification`, `Certificateur`) et celle de la liste publique des organismes de formation (`OrganismeFormation`, `ChangementOrganismeFormation`) ; `prisma/migrations/`. Le client est généré dans `src/generated/prisma` (ignoré par le lint).

- `src/dossier/` — `POST /api/dossier` et `GET /api/dossier/:id`, avec session : créer un dossier et le lire, réservé au compte qui l'a créé. Détail dans `docs/donnees.md`.
- `src/etablissement/` — `GET /api/etablissement`, recherche dans le répertoire Sirene de l'Insee (clé `INSEE_API_KEY`). `EtablissementService.findAdressesBySiret` rend l'adresse de 1 000 établissements par appel, pour `organisme-formation/`. `sirene-adresse.ts` lit l'adresse que rend Sirene, en France ou à l'étranger ; `adresse-etablissement.ts` la met à la forme commune de `packages/api-contract/src/adresse/` (`buildAdresseEtablissement`, `null` quand le contrat ne sait pas la porter), la met à plat pour une table (`flattenAdresse`) et la rassemble à la lecture (`nestAdresse`).
- `src/secteur-activite/` — `GET /api/secteur-activite`, les 732 sous-classes de la NAF rév. 2 (`libelles-naf.ts`, lu aussi par `etablissement/`), sans session.
- `src/metier-rome/` — copie du référentiel ROME de France Travail : `FranceTravailClient` (identifiants `FRANCE_TRAVAIL_IO_*`), `MetierRomeService.syncMetiersRome()`, et `MetierRomeSyncTask`, qui la lance chaque jour et au démarrage tant que la base est vide, jamais deux fois en même temps. `GET /api/appellation-rome` (`appellation-rome.controller.ts`) y cherche une appellation mot par mot, sans accents, avec session. Détail dans `docs/donnees.md`.
- `src/certification/` — copie des répertoires RNCP et RS de France compétences, importée chaque jour à 4 h depuis les deux exports XML de data.gouv (`FranceCompetencesClient`, sans clé, `CertificationSyncTask`), fiches et certificateurs inactifs compris. `GET /api/certification` y cherche par numéro, abrégé ou intitulé une fiche active dotée d'un certificateur actif, avec session. Détail dans `docs/donnees.md`.
- `src/organisme-formation/` — copie de la liste publique des organismes de formation du ministère du Travail, importée chaque jour à 5 h (`ListePubliqueClient`, sans clé, `OrganismeFormationSyncTask`), complétée par Sirene pour les adresses que la liste ne donne pas, avec un journal des changements. L'adresse y est gardée champ par champ, sans son libellé : le repository rend ces champs tels quels, et c'est le service qui en fait une adresse ou l'écarte. `GET /api/organisme-formation` y cherche un organisme par SIRET, numéro de déclaration d'activité, dénomination ou commune, avec session. Détail dans `docs/donnees.md`.
- `src/common/validation.pipe.ts` — pipe global : une entrée déclarée par `{ schema }` est validée par le schéma du contrat.
- `src/common/wait.ts` — `wait(ms)`, une promesse résolue après le délai.
- `src/common/zip-entry.ts` — `readFirstZipEntry(zip)`, le premier fichier d'un zip décompressé en flux.
- `src/common/retry-after.ts` — `parseRetryAfterMs`, le délai annoncé par une 429.
- `src/common/rate-limited-caller.ts` — `RateLimitedCaller`, les appels en série à une API à quota : espacés, et repris une fois après une 429 (France Travail, Sirene).
- `src/common/chunk.ts` — `chunk(items, size)`, pour écrire ou appeler par paquets.
- `src/common/exclusive-sync.ts` — `ExclusiveSync`, une synchronisation à la fois, dont l'erreur est journalisée sans être levée (les trois tâches `*.task.ts`).
- `src/common/collapse-whitespace.ts` — `collapseWhitespace`, pour un texte lu dans un fichier.
- `src/common/join-parts.ts` — `joinParts`, les parties non vides d'une adresse ou d'un nom jointes par une espace.

Le découpage cible des modules métier est dans `architecture-api.md`, « Découpage des dossiers ».

## Conventions

- **`docs/conventions/architecture-api.md`** — trois couches (contrôleur → service → repository), repository abstrait par module, un type Prisma ne franchit jamais la frontière HTTP. Résumé chargé automatiquement : `.claude/rules/api.md`.
- **Avant toute table, colonne, enum, module ou migration : lire `docs/conventions/nommage.md` en entier** (skill `convention-nommage`) et vérifier `glossaire.md`.
- `docs/authentification.md` (parcours) et `docs/donnees.md` (base : Keycloak fait foi, `account` et `session` sont une projection).
- ESLint `@etape/eslint-config/base`.

## État et pièges

- Pas encore en place : filtre d'exceptions global, journaux pino et `correlationId`, Sentry. Ne pas supposer que l'en-tête `x-request-id` ou le corps `ApiErrorBody` attendus par `packages/api-client` sont déjà produits.
- `packages/api-contract` et `packages/utils` sont lus compilés (`dist/`) : sans leur `run build`, l'API ne démarre pas hors de turbo.
- `typecheck` et `test` lancent `prisma generate` : un `src/generated/` absent n'est pas une erreur.
- Sur une base vide, le démarrage appelle France Travail pour charger le référentiel ROME, data.gouv pour les certifications (une vingtaine de secondes), puis le ministère du Travail et Sirene pour les organismes de formation (4 min environ, 90 appels à Sirene). Sans réseau ou avec un secret faux, l'API démarre quand même et journalise l'erreur.
