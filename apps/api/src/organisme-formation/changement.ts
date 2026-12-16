import {
  TYPE_CHANGEMENT,
  type ChangementOrganismeFormation,
  type StoredOrganismeFormation,
  type TypeChangement,
} from "./organisme-formation.types.js";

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

/** Le changement d'adresse à noter, s'il y en a un : c'est le libellé qui se compare. */
export function findChangementAdresse(
  known: Pick<StoredOrganismeFormation, "id" | "adresse">,
  next: Pick<StoredOrganismeFormation, "adresse">,
): ChangementOrganismeFormation | null {
  return findChangement(
    known.id,
    TYPE_CHANGEMENT.ADRESSE,
    known.adresse?.libelle ?? null,
    next.adresse?.libelle ?? null,
  );
}
