import type { AdresseEtablissement } from "../etablissement/etablissement.types.js";
import { findChangement } from "./changement.js";
import { formatAdresse } from "./format-adresse.js";
import {
  ORIGINE_ADRESSE,
  TYPE_CHANGEMENT,
  type ChangementOrganismeFormation,
  type CheckedOrganismeFormation,
  type SireneCheck,
  type StoredOrganismeFormation,
} from "./organisme-formation.types.js";

/**
 * Les organismes à redemander à Sirene, parmi ceux de la liste dont elle ne donne pas l'adresse :
 * tous ceux jamais vérifiés, puis les `recheckLimit` vérifiés depuis le plus longtemps.
 */
export function selectOrganismesFormationToCheck(
  stored: StoredOrganismeFormation[],
  recheckLimit: number,
): StoredOrganismeFormation[] {
  const neverChecked: StoredOrganismeFormation[] = [];
  const checked: { known: StoredOrganismeFormation; checkedAt: number }[] = [];
  for (const known of stored) {
    if (known.isRetire || known.origineAdresse === ORIGINE_ADRESSE.LISTE_PUBLIQUE) continue;

    if (known.sireneCheckedAt === null) neverChecked.push(known);
    else checked.push({ known, checkedAt: known.sireneCheckedAt.getTime() });
  }

  const oldestChecked = checked
    .sort((a, b) => a.checkedAt - b.checkedAt)
    .slice(0, recheckLimit)
    .map(({ known }) => known);

  return [...neverChecked, ...oldestChecked];
}

/**
 * Ce que la réponse de Sirene change pour `organismesFormation`. Un organisme dont Sirene ne
 * connaît pas le SIRET perd l'adresse qu'il gardait, et n'est pas redemandé avant son tour.
 */
export function buildSireneCheck(
  organismesFormation: StoredOrganismeFormation[],
  adresses: AdresseEtablissement[],
  checkedAt: Date,
): SireneCheck {
  const adresseBySiret = new Map(adresses.map((adresse) => [adresse.siret, adresse]));

  const check: SireneCheck = { checked: [], changements: [] };
  for (const known of organismesFormation) {
    const found = adresseBySiret.get(known.siret);
    const checked: CheckedOrganismeFormation = {
      id: known.id,
      adresse: found?.adresse ?? null,
      codePostal: found?.codePostal ?? null,
      commune: found?.commune ?? null,
      origineAdresse: found ? ORIGINE_ADRESSE.SIRENE : null,
      statutDiffusion: found?.statutDiffusion ?? null,
      sireneCheckedAt: checkedAt,
    };

    check.checked.push(checked);
    check.changements.push(...findChangements(known, checked));
  }
  return check;
}

function findChangements(
  known: StoredOrganismeFormation,
  checked: CheckedOrganismeFormation,
): ChangementOrganismeFormation[] {
  return [
    findChangement(known.id, TYPE_CHANGEMENT.ADRESSE, formatAdresse(known), formatAdresse(checked)),
    findChangement(
      known.id,
      TYPE_CHANGEMENT.STATUT_DIFFUSION,
      known.statutDiffusion,
      checked.statutDiffusion,
    ),
  ].filter((changement) => changement !== null);
}
