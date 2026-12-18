import { z } from "zod";

import { LONGUEUR_MAX_TEXTE, LONGUEUR_MAX_TEXTE_MESSAGE } from "./domain/longueur-max-texte";

/** Une zone de texte facultative, limitée à `LONGUEUR_MAX_TEXTE` caractères. */
export const texteFacultatifSchema = z
  .string()
  .trim()
  .max(LONGUEUR_MAX_TEXTE, LONGUEUR_MAX_TEXTE_MESSAGE);
