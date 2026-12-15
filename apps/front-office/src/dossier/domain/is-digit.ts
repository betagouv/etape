/** Vrai pour un chiffre : le seul caractère qu'un SIRET ou un téléphone garde de la saisie. */
export function isDigit(char: string): boolean {
  return /\d/.test(char);
}
