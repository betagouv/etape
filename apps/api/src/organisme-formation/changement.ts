import type { ChangementOrganismeFormation, TypeChangement } from "./organisme-formation.types.js";

/** Le changement à noter, s'il y en a un. */
export function findChangement(
  organismeFormationId: string,
  typeChangement: TypeChangement,
  previousValue: string | null,
  newValue: string | null,
): ChangementOrganismeFormation | null {
  // Une valeur qui arrive là où il n'y en avait pas est un premier renseignement, pas un changement.
  if (previousValue === null) return null;
  if (previousValue === newValue) return null;

  return { organismeFormationId, typeChangement, previousValue, newValue };
}
