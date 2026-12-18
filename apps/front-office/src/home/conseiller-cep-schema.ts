import { EmailConseillerSchema } from "@etape/api-contract";
import { z } from "zod";

/** Le nom du champ de la fenêtre « Votre conseiller CEP », aussi l'`id` de son contrôle. */
export const EMAIL_CONSEILLER_FIELD = "emailConseiller";

/** Le libellé du champ, aussi lu avec son erreur. */
export const EMAIL_CONSEILLER_LABEL = "Adresse e-mail de votre conseiller CEP (facultatif)";

/** L'exemple que donnent l'aide du champ et son erreur. */
export const EMAIL_CONSEILLER_EXAMPLE = "nom@domaine.fr";

/** Facultatif : vide, le projet se crée sans adresse. */
export const conseillerCepSchema = z.object({
  [EMAIL_CONSEILLER_FIELD]: z
    .string()
    .trim()
    .refine(
      (email) => !email || EmailConseillerSchema.safeParse(email).success,
      `Saisissez une adresse e-mail valide, par exemple ${EMAIL_CONSEILLER_EXAMPLE}.`,
    ),
});

/** Ce que contient le formulaire. */
export type ConseillerCepFormData = z.infer<typeof conseillerCepSchema>;
