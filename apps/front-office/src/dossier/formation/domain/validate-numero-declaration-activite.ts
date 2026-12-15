import { formatCode } from "../../domain/format-code";

// 671 numéros de la liste publique portent une lettre, comme « 9313P010213 ».
const NUMERO_DECLARATION_ACTIVITE_PATTERN = /^[\dA-Z]{11}$/;

/** Le message du contrôle du numéro de déclaration d'activité (NDA). */
export const NUMERO_DECLARATION_ACTIVITE_MESSAGE =
  "Le numéro de déclaration d’activité doit comporter 11 chiffres ou lettres.";

/** Vrai si la saisie compte 11 chiffres ou lettres, espaces et casse mis à part. */
export function isNumeroDeclarationActiviteComplete(value: string): boolean {
  return NUMERO_DECLARATION_ACTIVITE_PATTERN.test(formatCode(value));
}
