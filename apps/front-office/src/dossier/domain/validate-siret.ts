const SIRET_PATTERN = /^\d{14}$/;

/** Le message du contrôle, le même dans tous les volets qui demandent un SIRET. */
export const SIRET_MESSAGE = "Le numéro SIRET doit comporter 14 chiffres.";

/** Vrai si la saisie compte 14 chiffres, les espaces de `formatSiret` mis à part. */
export function isSiretComplete(value: string): boolean {
  return SIRET_PATTERN.test(value.replace(/\s/g, ""));
}
