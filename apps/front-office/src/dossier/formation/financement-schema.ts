import { z } from "zod";

import {
  CURRENT_FINANCEMENT_PATH,
  FINANCEUR,
  STATUT_DEMANDE,
  type CurrentFinancementPath,
} from "./domain/financement";
import { montantFacultatifSchema } from "./montant-schema";

/** Les messages des champs exigés du financement en cours de saisie. */
export const FINANCEMENT_REQUIRED_MESSAGES: Record<CurrentFinancementPath, string> = {
  [CURRENT_FINANCEMENT_PATH.financeur]: "Veuillez choisir le financeur.",
  [CURRENT_FINANCEMENT_PATH.precisionFinanceur]: "Veuillez préciser le financeur.",
  [CURRENT_FINANCEMENT_PATH.montantDemande]: "Veuillez indiquer le montant demandé.",
  [CURRENT_FINANCEMENT_PATH.statutDemande]: "Veuillez indiquer où en est votre demande.",
};

/**
 * Le financement en cours de saisie : le champ `currentFinancement` du volet. Ses champs ne sont
 * exigés que tant que la carte est ouverte : le `superRefine` du volet s'en charge
 * (`findOpenFinancementFields`).
 */
export const currentFinancementSchema = z.object({
  financeur: z.enum(FINANCEUR).optional(),
  precisionFinanceur: z.string().trim(),
  montantDemande: montantFacultatifSchema,
  statutDemande: z.enum(STATUT_DEMANDE).optional(),
});

/** L'état de la carte de saisie, à étaler dans le schéma du volet à côté de `currentFinancement`. */
export const currentFinancementStateSchema = z.object({
  // Vrai tant que la carte de saisie est ouverte : elle se referme sur chaque financement validé.
  hasCurrentFinancement: z.boolean(),
  // Le financement validé que la saisie modifie ; `null` pour un nouveau financement.
  currentFinancementId: z.string().nullable(),
});

/** Un financement validé ; contrôlé à sa validation (`createFinancement`). */
export const financementSchema = z.object({
  id: z.string(),
  financeur: z.enum(FINANCEUR),
  precisionFinanceur: z.string(),
  montantDemande: z.string(),
  statutDemande: z.enum(STATUT_DEMANDE),
});
