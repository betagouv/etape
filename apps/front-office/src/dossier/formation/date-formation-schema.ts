import { z } from "zod";

import { isDateFormationInPast } from "./domain/dates-formation";

/** Une date de la formation, choisie entre aujourd'hui et son horizon, en années. */
export function dateFormationSchema(
  requiredMessage: string,
  isAfterHorizon: (value: string, today: Date) => boolean,
  horizonAnnees: number,
): z.ZodString {
  return z
    .string()
    .min(1, requiredMessage)
    .refine(
      (value) => !isDateFormationInPast(value, new Date()),
      "La formation ne doit pas avoir commencé : choisissez une date à partir d’aujourd’hui.",
    )
    .refine(
      (value) => !isAfterHorizon(value, new Date()),
      `Choisissez une date dans les ${horizonAnnees} ans à venir.`,
    );
}
