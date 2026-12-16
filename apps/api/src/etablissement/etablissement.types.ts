import type { AdresseEtablissement, StatutDiffusion } from "@etape/api-contract";

/** Ce que Sirene diffuse de l'adresse d'un établissement ; `null` quand il ne donne ni commune ni pays. */
export interface FoundAdresseEtablissement {
  siret: string;
  adresse: AdresseEtablissement | null;
  statutDiffusion: StatutDiffusion;
}

/** Ce que Sirene rend pour une série de SIRET ; celui qu'il ne connaît pas n'y figure pas. */
export interface FoundAdressesEtablissement {
  adresses: FoundAdresseEtablissement[];
  /** Établissements que Sirene connaît, mais rend sous une forme illisible. */
  invalidSirets: string[];
}
