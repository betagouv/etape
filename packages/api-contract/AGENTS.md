# packages/api-contract — consignes pour les agents

Vue d'ensemble du dépôt : [`docs/cartographie.md`](../../docs/cartographie.md).

## Rôle

La seule chose que le front et l'API partagent : le **contrat de chaque route** (méthode, chemin, schémas zod des paramètres, du corps et de la réponse). Un même fichier sert à valider côté API et à typer côté front. S'y ajoutent des fonctions pures sans dépendance qui dérivent une valeur du contrat (`buildRoutePath`, `buildLibelleAdresse`) : rien d'autre (`architecture-api.md`, décision 3, principe 2).

## Ici / ailleurs

- Ici : les définitions de route et leurs schémas zod, rangés par domaine métier (`src/dossier/dossier.routes.ts`, `dossier.schema.ts`…), et les fonctions pures qui dérivent une valeur de ces schémas.
- Ailleurs : l'implémentation de la route → `apps/api` ; son appel → l'app front, avec TanStack Query sur `packages/api-client`.

## Lancer et vérifier

**Ne dépend que de zod** : ni NestJS, ni React, ni axios. Compilé par `tsc` dans `dist/`, que Node lit (condition d'export `node` : l'API, les tests) ; TypeScript et Vite lisent `src/`. Turbo le construit avant `dev` et `test`, et le recompile à chaque modification pendant `pnpm run dev` (tâche `dev` lancée avec celle de l'API).

```bash
pnpm --filter @etape/api-contract run build
pnpm --filter @etape/api-contract run lint
pnpm --filter @etape/api-contract run test
pnpm --filter @etape/api-contract run typecheck
```

## Où vivent les choses

- `src/route-definition.ts` — `HTTP_METHODS`, `RouteDefinition` et les types `RouteParams`, `RouteQuery`, `RouteBody`, `RouteResponse`.
- `src/build-route-path.ts` — `buildRoutePath`.
- `src/adresse/` — la forme commune d'une adresse (glossaire, « Adresse »), à reprendre par tout contrat qui en porte une : `AdresseSchema`, sa variante `AdresseEtablissementSchema`, dont la voie, le code postal et le code commune peuvent manquer et qui admet une adresse à l'étranger (`isEtranger`, `pays`, `codePays`), `buildLibelleAdresse`, qui assemble le libellé, `formatVoie` (numéro et voie) et `CODE_POSTAL_PATTERN`, dans un module sans zod (tests à côté).

## Conventions

- `docs/conventions/architecture-api.md`, décision 3, et `stack-front.md`, décision 5 (exemples de contrat).
- Noms des routes et des schémas : skill `convention-nommage` (route métier en français, grammaire en anglais).
- Le paquet est déclaré `"sideEffects": false` : un module n’y fait que déclarer et exporter. C’est ce qui permet au thème Keycloak d’importer `buildLibelleAdresse`, `formatVoie` et `CODE_POSTAL_PATTERN` sans embarquer zod (+26 Ko compressés sur l’écran d’inscription sinon, mesuré le 2026-12-15).

## État

Routes : `auth/` (session), `dossier/` (création et lecture d'un dossier), `etablissement/` (recherche Sirene du volet « Ma situation professionnelle »), `secteur-activite/` (NAF rév. 2), `metier-rome/` (recherche d'une appellation ROME du volet « Mon futur métier »), `certification/` (recherche d'une fiche RNCP ou RS du volet « Ma formation ») et `organisme-formation/` (recherche d'un organisme de formation du même volet). Un contrat s'écrit avec l'écran qui appelle la route, pas avant : ne pas en ajouter « pour préparer ».
