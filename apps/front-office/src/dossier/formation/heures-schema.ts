import { z } from "zod";

import { parseHeures } from "./domain/heures-formation";

/** Un nombre d'heures entier, d'au moins une heure. */
export function heuresSchema(requiredMessage: string, example: string): z.ZodString {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine(
      (value) => value === "" || parseHeures(value) !== undefined,
      `Indiquez un nombre entier d’heures, par exemple ${example}.`,
    )
    .refine((value) => parseHeures(value) !== 0, "Indiquez au moins 1 heure.");
}
