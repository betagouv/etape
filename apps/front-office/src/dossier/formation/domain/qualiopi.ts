import type { OrganismeFormation } from "@etape/api-contract";

/** La mention Qualiopi d'un organisme certifié pour ses actions de formation ; `null` sinon. */
export function formatQualiopi({
  isQualiopiActionFormation,
}: Pick<OrganismeFormation, "isQualiopiActionFormation">): string | null {
  return isQualiopiActionFormation ? "Certifié pour les actions de formation" : null;
}
