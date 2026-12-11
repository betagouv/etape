import type { FoundAdressesEtablissement } from "../etablissement/etablissement.types.js";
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
 * connaît pas le SIRET perd l'adresse qu'il gardait et attend son tour ; celui dont l'établissement
 * est illisible la garde, et n'attend son tour que si Sirene l'avait déjà vérifiée pour ce SIRET.
 */
export function buildSireneCheck(
  organismesFormation: StoredOrganismeFormation[],
  { adresses, invalidSirets }: FoundAdressesEtablissement,
  checkedAt: Date,
): SireneCheck {
  const adresseBySiret = new Map(adresses.map((adresse) => [adresse.siret, adresse]));
  const invalidSiretSet = new Set(invalidSirets);

  const check: SireneCheck = {
    checked: [],
    changements: [],
    unknownSiretCount: 0,
    invalidSiretCount: 0,
  };
  for (const known of organismesFormation) {
    if (invalidSiretSet.has(known.siret)) {
      check.checked.push({
        id: known.id,
        adresse: known.adresse,
        codePostal: known.codePostal,
        commune: known.commune,
        origineAdresse: known.origineAdresse,
        statutDiffusion: known.statutDiffusion,
        // Jamais vérifiée pour ce SIRET (nouveau, ou changé) : l'organisme reste à redemander.
        sireneCheckedAt: known.sireneCheckedAt === null ? null : checkedAt,
      });
      check.invalidSiretCount += 1;
      continue;
    }

    const found = adresseBySiret.get(known.siret);
    if (!found) check.unknownSiretCount += 1;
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
