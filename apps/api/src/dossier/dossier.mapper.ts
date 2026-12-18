import type { Dossier as DossierResponse } from "@etape/api-contract";

import type { Dossier } from "./dossier.types.js";

export function toDossierResponse(dossier: Dossier): DossierResponse {
  return {
    id: dossier.id,
    typeProjet: dossier.typeProjet,
    statut: dossier.statut,
  };
}
