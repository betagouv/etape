import { z } from "zod";

import { parseInteger } from "@/lib/parse-integer";

/** Un nombre d'heures entier, d'au moins une heure. */
export function heuresSchema(requiredMessage: string, example: string): z.ZodString {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine(
      (value) => value === "" || parseInteger(value) !== undefined,
      `Indiquez un nombre entier d’heures, par exemple ${example}.`,
    )
    .refine((value) => parseInteger(value) !== 0, "Indiquez au moins 1 heure.");
}
