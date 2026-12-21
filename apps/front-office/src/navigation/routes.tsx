import { HOME_PATH, sessionRootRoute } from "@etape/session";
import { createRoute, notFound, redirect } from "@tanstack/react-router";

import { AppLayout } from "@/components/app-layout";
import { PlaceholderScreen } from "@/components/placeholder-screen";
import { DossierPendingScreen } from "@/dossier/components/dossier-pending-screen";
import { DossierScreen } from "@/dossier/components/dossier-screen";
import { VoletScreen } from "@/dossier/components/volet-screen";
import { isVoletId } from "@/dossier/domain/volets";
import { FIRST_VOLET_ID } from "@/dossier/domain/volets-dossier";
import { loadDossier } from "@/dossier/load-dossier";
import { HomeScreen } from "@/home/components/home-screen";
import { VOLET_PATH } from "./paths";

// Garde de démarrage, avis et dialogue d'expiration : communs aux deux fronts,
// dans `@etape/session`.
const appLayoutRoute = createRoute({
  getParentRoute: () => sessionRootRoute,
  id: "app",
  component: AppLayout,
});

const homeRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: HOME_PATH,
  component: HomeScreen,
});

const accountRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: "profil",
  component: () => <PlaceholderScreen title="Mon profil" />,
});

const dossierRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: "dossiers/$dossierId",
  loader: ({ context, params }) => loadDossier(context.queryClient, params.dossierId),
  // Lu une fois : une relecture en arrière-plan qui échouerait remplacerait l'écran par une
  // erreur, et la saisie en cours avec lui.
  staleTime: Infinity,
  // La saisie d'un dossier ne doit pas passer dans un autre.
  remountDeps: ({ params }) => params.dossierId,
  component: DossierScreen,
  pendingComponent: DossierPendingScreen,
});

const dossierIndexRoute = createRoute({
  getParentRoute: () => dossierRoute,
  path: "/",
  beforeLoad: ({ params }) => {
    throw redirect({ to: VOLET_PATH, params: { ...params, voletId: FIRST_VOLET_ID } });
  },
});

// Une seule route : la mise en page, et le focus avec, restent en place d'un volet à l'autre.
const voletRoute = createRoute({
  getParentRoute: () => dossierRoute,
  path: "$voletId",
  params: {
    parse: ({ voletId }) => {
      if (!isVoletId(voletId)) throw notFound();
      return { voletId };
    },
    stringify: ({ voletId }) => ({ voletId }),
  },
  component: VoletScreen,
});

export const routeTree = sessionRootRoute.addChildren([
  appLayoutRoute.addChildren([
    homeRoute,
    accountRoute,
    dossierRoute.addChildren([dossierIndexRoute, voletRoute]),
  ]),
]);
