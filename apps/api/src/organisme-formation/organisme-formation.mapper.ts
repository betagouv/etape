import type { SearchOrganismesFormationResponse } from "@etape/api-contract";

import { formatAdresse } from "./format-adresse.js";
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
      adresse: formatAdresse(organismeFormation),
      statutDiffusion: organismeFormation.statutDiffusion,
      isQualiopiActionFormation: organismeFormation.isQualiopiActionFormation,
    })),
  };
}
