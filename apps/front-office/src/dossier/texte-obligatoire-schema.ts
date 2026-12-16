import { z } from "zod";

import { LONGUEUR_MAX_TEXTE, LONGUEUR_MAX_TEXTE_MESSAGE } from "./domain/longueur-max-texte";

/** Une zone de texte exigée, limitée à `LONGUEUR_MAX_TEXTE` caractères. */
export function texteObligatoireSchema(requiredMessage: string): z.ZodString {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .max(LONGUEUR_MAX_TEXTE, LONGUEUR_MAX_TEXTE_MESSAGE);
}
