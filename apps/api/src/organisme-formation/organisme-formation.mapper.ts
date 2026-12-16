import type { SearchOrganismesFormationResponse } from "@etape/api-contract";

import type { OrganismeFormationSearchResult } from "./organisme-formation.types.js";

export function toSearchOrganismesFormationResponse(
  result: OrganismeFormationSearchResult,
): SearchOrganismesFormationResponse {
  return {
    organismeFormationCount: result.organismeFormationCount,
    organismesFormation: result.organismesFormation.map((organismeFormation) => ({
      numeroDeclarationActivite: organismeFormation.numeroDeclarationActivite,
      siret: organismeFormation.siret,
      denomination: organismeFormation.denomination,
      adresse: organismeFormation.adresse,
      statutDiffusion: organismeFormation.statutDiffusion,
      isQualiopiActionFormation: organismeFormation.isQualiopiActionFormation,
    })),
  };
}
