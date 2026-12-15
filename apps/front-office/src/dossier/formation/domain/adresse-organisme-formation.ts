import { STATUT_DIFFUSION, type OrganismeFormation } from "@etape/api-contract";

// Sirene ne diffuse que la commune : sans la mention, elle passerait pour l'adresse complète.
const MENTION_DIFFUSION_PARTIELLE = "commune seule, adresse non diffusée";

/** Le libellé de l'adresse de l'organisme, avec la mention de la diffusion partielle s'il y a lieu ; `null` sans adresse. */
export function formatAdresseOrganismeFormation({
  adresse,
  statutDiffusion,
}: Pick<OrganismeFormation, "adresse" | "statutDiffusion">): string | null {
  if (adresse === null) return null;
  return statutDiffusion === STATUT_DIFFUSION.PARTIELLE
    ? `${adresse.libelle} (${MENTION_DIFFUSION_PARTIELLE})`
    : adresse.libelle;
}
