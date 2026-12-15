import type { AdresseEtablissement } from "./adresse.schemas.js";

/**
 * L'adresse en une ligne : numéro, voie, complément, code postal, puis l'arrondissement s'il
 * existe, sinon la commune. « 10 Rue Nationale 75013 Paris 13e Arrondissement ».
 */
export function buildLibelleAdresse({
  numeroVoie,
  voie,
  complement,
  codePostal,
  commune,
  arrondissement,
}: Omit<AdresseEtablissement, "libelle" | "codeCommune">): string {
  return [numeroVoie, voie, complement, codePostal, arrondissement ?? commune]
    .filter(Boolean)
    .join(" ");
}
