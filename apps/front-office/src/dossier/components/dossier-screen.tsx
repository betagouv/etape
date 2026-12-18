import { Outlet, useLoaderData } from "@tanstack/react-router";

import { Surface } from "@etape/ui/components/surface";

import { DOSSIER_ROUTE_ID } from "@/navigation/paths";
import { NOM_DISPOSITIF_DD } from "../domain/dispositif";
import { computeDossierProgress } from "../domain/progress";
import { TYPE_PROJET_LABELS } from "../domain/type-projet";
import { VOLETS_DOSSIER } from "../domain/volets-dossier";
import { DossierVoletsContext } from "../dossier-volets-context";
import { useDossierVoletsValue } from "../hooks/use-dossier-volets-value";
import { DossierHeader } from "./dossier-header";

/** En-tête du dossier, commun à toutes ses étapes, et formulaires des volets. */
export function DossierScreen() {
  const { typeProjet, statut } = useLoaderData({ from: DOSSIER_ROUTE_ID });
  const volets = useDossierVoletsValue();
  const { completed } = computeDossierProgress(Object.values(volets.voletProgress));

  return (
    <DossierVoletsContext value={volets}>
      <Surface surface="page" className="flex-1">
        {/* Le numéro et l'horodatage attendent leurs tickets. */}
        <DossierHeader
          title={NOM_DISPOSITIF_DD}
          subtitle={TYPE_PROJET_LABELS[typeProjet]}
          numero={null}
          statut={statut}
          updatedAtLabel={null}
          progress={{ completed, total: VOLETS_DOSSIER.length }}
        />
        <Outlet />
      </Surface>
    </DossierVoletsContext>
  );
}
