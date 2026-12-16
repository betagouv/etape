# apps/keycloak-theme — consignes pour les agents

Vue d'ensemble du dépôt : [`docs/cartographie.md`](../../docs/cartographie.md). **Le [`README.md`](./README.md) de ce dossier fait foi** pour les écrans, leurs choix et leurs limites : le lire avant de modifier un écran.

## Rôle

Thème Keycloak d'ETAPE, écrit en React avec Keycloakify : écrans de connexion, d'inscription, de mot de passe, et gabarits d'e-mail. **Ce n'est pas un serveur** : le build produit un JAR que le Keycloak lancé par Docker charge.

## Ici / ailleurs

- Ici : l'apparence et les textes des écrans Keycloak et des e-mails.
- Ailleurs : le parcours de connexion, la session, le compte → `apps/api/src/auth/` ; un client OIDC, une URI de redirection, FranceConnect, le choix du thème → `keycloak/realms/etape-realm.json` ; une couleur ou un token → `packages/ui/src/styles/globals.css`.

## Lancer et vérifier

Keycloakify 11 sur Vite 8, React 19, Tailwind 4. Le JAR demande **Maven** ; la CI ne lance que `build:bundle` (sans JAR).

```bash
pnpm run build --filter=@etape/keycloak-theme   # JAR dans dist_keycloak/
docker compose up -d keycloak-providers && docker compose restart keycloak
pnpm --filter @etape/keycloak-theme run test    # Vitest
pnpm --filter @etape/keycloak-theme run storybook  # Keycloak jetable avec le realm du dépôt
```

C'est `keycloak-providers` qui recopie le JAR dans le volume d'extensions : un simple redémarrage de Keycloak servirait l'ancien.

## Où vivent les choses

- `src/login/pages/` — un fichier par écran ; `src/login/KcPage.tsx` aiguille selon l'écran demandé ; `Template.tsx`, `i18n.ts`.
- `src/login/components/` — formulaire, alerte, bouton FranceConnect, règles de mot de passe.
- `src/email/` — gabarits FreeMarker (`html/`, `text/`) et `messages/`.
- `src/styles/theme.css` — reprend les variables de `packages/ui`.

## Conventions

- Dans la portée de `docs/conventions/react.md` (design system compris), `typescript.md` et `accessibilite.md`, sauf ce que Keycloakify impose : signature de `Template` et des pages, pages en `export default`, code généré, noms de champ de `messagesPerField` en littéral. La liste fait foi en tête de `react.md`.
- Le bouton FranceConnect suit son propre kit graphique, Marianne comprise : c'est une exigence de FranceConnect, vérifiée à l'homologation. Cela n'en fait pas un service de l'État : pas de DSFR pour le reste des écrans.
- ESLint `@etape/eslint-config/react-internal` : les règles `jsx-a11y` ne s'appliquent pas ici.

## État et pièges

- Pas de script `typecheck` : `tsc` ne tourne que dans `build:bundle`.
- `packages/api-contract` est lu compilé (`dist/`) par Vitest : sans son `run build`, les quatre fichiers de test de l'adresse échouent hors de turbo (`Failed to resolve import "@etape/api-contract"`).
- Pas de port fixé : `pnpm run dev` prend 5173, comme `apps/front-office`.
