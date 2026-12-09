const NUMERO_DECLARATION_ACTIVITE_PATTERN = /^\d{11}$/;

/** Le message du contrôle du numéro de déclaration d'activité (NDA). */
export const NUMERO_DECLARATION_ACTIVITE_MESSAGE =
  "Le numéro de déclaration d’activité doit comporter 11 chiffres.";

/** Vrai si la saisie compte 11 chiffres, espaces mis à part. */
export function isNumeroDeclarationActiviteComplete(value: string): boolean {
  return NUMERO_DECLARATION_ACTIVITE_PATTERN.test(value.replace(/\s/g, ""));
}
