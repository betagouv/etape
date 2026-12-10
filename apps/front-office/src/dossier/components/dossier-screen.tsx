import { Outlet } from "@tanstack/react-router";

import { Surface } from "@etape/ui/components/surface";

import { computeDossierProgress } from "../domain/progress";
import { STATUT_DOSSIER } from "../domain/statut-dossier";
import { VOLETS_DOSSIER } from "../domain/volets-dossier";
import { DossierVoletsContext } from "../dossier-volets-context";
import { useDossierVoletsValue } from "../hooks/use-dossier-volets-value";
import { DossierHeader } from "./dossier-header";

/** En-tête du dossier, commun à toutes ses étapes, et formulaires des volets. */
export function DossierScreen() {
  const volets = useDossierVoletsValue();
  const { completed } = computeDossierProgress(Object.values(volets.voletProgress));

  return (
    <DossierVoletsContext value={volets}>
      <Surface surface="page" className="flex-1">
        {/* Numéro, horodatage : en attendant l'API. */}
        <DossierHeader
          title="Démission-reconversion"
          subtitle="Projet de formation"
          numero=""
          statut={STATUT_DOSSIER.BROUILLON}
          updatedAtLabel={null}
          progress={{ completed, total: VOLETS_DOSSIER.length }}
        />
        <Outlet />
      </Surface>
    </DossierVoletsContext>
  );
}
