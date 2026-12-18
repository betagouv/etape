import { z } from "zod";

import { isMontantTooLarge, isMontantUnreadable, parseMontant } from "./domain/montant";

/** Un montant facultatif : vide, ou un nombre entier d'euros d'au moins 1 €. */
export const montantFacultatifSchema = z
  .string()
  .trim()
  .refine(
    (value) => !isMontantUnreadable(value) || isMontantTooLarge(value),
    "Indiquez un montant en euros, sans centimes, par exemple 6000.",
  )
  .refine((value) => !isMontantTooLarge(value), "Ce montant est trop élevé. Vérifiez votre saisie.")
  .refine((value) => parseMontant(value) !== 0, "Indiquez au moins 1\u00a0€.");

/** Un montant exigé : un nombre entier d'euros d'au moins 1 €. */
export function montantSchema(requiredMessage: string): z.ZodString {
  return montantFacultatifSchema.min(1, requiredMessage);
}
