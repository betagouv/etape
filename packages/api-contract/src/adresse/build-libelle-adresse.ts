/** Les champs dont le libellé est fait ; `pays` seulement pour une adresse à l'étranger. */
export interface LibelleAdresseParts {
  numeroVoie: string | null;
  voie: string | null;
  complement: string | null;
  codePostal: string | null;
  commune: string | null;
  arrondissement: string | null;
  pays?: string | null;
}

/**
 * L'adresse en une ligne : numéro, voie, complément, code postal, puis l'arrondissement s'il
 * existe, sinon la commune, et le pays à l'étranger.
 * « 10 Rue Nationale 75013 Paris 13e Arrondissement », « ZEIL 2 60313 FRANKFURT AM MAIN ALLEMAGNE ».
 */
export function buildLibelleAdresse({
  numeroVoie,
  voie,
  complement,
  codePostal,
  commune,
  arrondissement,
  pays,
}: LibelleAdresseParts): string {
  return [numeroVoie, voie, complement, codePostal, arrondissement ?? commune, pays]
    .filter(Boolean)
    .join(" ");
}
