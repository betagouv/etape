import type { AdresseEtablissement } from "@etape/api-contract";

import {
  buildAdresseEtablissement,
  toAdresseEtablissementParts,
  type AdresseEtablissementParts,
} from "./adresse-etablissement.js";

/**
 * Double de test : l'adresse à la forme commune faite des seuls champs donnés, en France par défaut.
 * Exclu du build (`tsconfig.build.json`).
 */
export function fakeAdresse(parts: Partial<AdresseEtablissementParts>): AdresseEtablissement {
  const adresse = buildAdresseEtablissement({ ...toAdresseEtablissementParts(null), ...parts });
  if (!adresse) throw new Error("Adresse de test que le contrat ne sait pas porter");

  return adresse;
}
