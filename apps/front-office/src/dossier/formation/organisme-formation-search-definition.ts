import {
  ORGANISME_FORMATION_SEARCH_MAX_LENGTH,
  ORGANISME_FORMATION_SEARCH_MIN_LENGTH,
  searchOrganismesFormation,
  type OrganismeFormation,
} from "@etape/api-contract";

import { httpClient } from "@/lib/clients";
import type { RemoteSearchDefinition, RemoteSearchResults } from "../hooks/use-remote-search";
import { ORGANISME_FORMATION_SEARCH_TEXTS } from "./domain/organisme-formation-search";
import { FORMATION_FIELD, FORMATION_FIELD_LABEL } from "./schema";

/** Le résumé d'erreurs mène à `#organismeFormation`. */
const ORGANISME_FORMATION_FIELD_ID = FORMATION_FIELD.ORGANISME_FORMATION;

async function fetchOrganismesFormation(
  search: string,
): Promise<RemoteSearchResults<OrganismeFormation>> {
  const response = await httpClient.get<unknown>(searchOrganismesFormation.path, {
    params: { search },
  });
  const { organismesFormation, organismeFormationCount } = searchOrganismesFormation.response.parse(
    response.data,
  );
  return { items: organismesFormation, totalCount: organismeFormationCount };
}

/** La recherche de l'organisme dans la liste publique des organismes de formation : son champ, ses textes et son appel. */
export const ORGANISME_FORMATION_SEARCH: RemoteSearchDefinition<OrganismeFormation> = {
  id: ORGANISME_FORMATION_FIELD_ID,
  label: FORMATION_FIELD_LABEL.organismeFormation,
  maxLength: ORGANISME_FORMATION_SEARCH_MAX_LENGTH,
  // Le numéro de déclaration d'activité est la clé de la liste : le SIRET n'y est pas unique.
  optionId: ({ numeroDeclarationActivite }) =>
    `${ORGANISME_FORMATION_FIELD_ID}-option-${numeroDeclarationActivite}`,
  texts: ORGANISME_FORMATION_SEARCH_TEXTS,
  queryKey: "organisme-formation",
  minLength: ORGANISME_FORMATION_SEARCH_MIN_LENGTH,
  fetchResults: fetchOrganismesFormation,
};
