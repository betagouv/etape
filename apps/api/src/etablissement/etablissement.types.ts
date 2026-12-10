/** Statut de l'établissement dans Sirene : en diffusion partielle, seule sa commune est diffusée. */
export const STATUT_DIFFUSION = {
  DIFFUSIBLE: "DIFFUSIBLE",
  PARTIELLE: "PARTIELLE",
} as const;

export type StatutDiffusion = (typeof STATUT_DIFFUSION)[keyof typeof STATUT_DIFFUSION];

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
