import type { StatutDiffusion } from "@etape/api-contract";

/** Ce que Sirene diffuse de l'adresse d'un établissement : `adresse` est la voie, numéro compris. */
export interface AdresseEtablissement {
  siret: string;
  adresse: string | null;
  codePostal: string | null;
  commune: string | null;
  statutDiffusion: StatutDiffusion;
}

/** Ce que Sirene rend pour une série de SIRET ; celui qu'il ne connaît pas n'y figure pas. */
export interface FoundAdressesEtablissement {
  adresses: AdresseEtablissement[];
  /** Établissements que Sirene connaît, mais rend sous une forme illisible. */
  invalidSirets: string[];
}
