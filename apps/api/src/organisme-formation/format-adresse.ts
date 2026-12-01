import type { AdresseOrganismeFormation } from "./organisme-formation.types.js";

/** « 4 ALLEE DU CARRE 92230 GENNEVILLIERS », la commune seule en diffusion partielle ; `null` sans rien. */
export function formatAdresse({
  adresse,
  codePostal,
  commune,
}: AdresseOrganismeFormation): string | null {
  const parts = [adresse, codePostal, commune].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : null;
}
