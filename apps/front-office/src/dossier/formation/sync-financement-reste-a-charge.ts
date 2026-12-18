import type { UseFormReturn } from "react-hook-form";

import { shouldClearFinancementResteACharge } from "./domain/recapitulatif";
import { FORMATION_FIELD, type FormationFormData } from "./schema";

/**
 * Vide « Comment financerez-vous le reste à charge ? » et son erreur quand il ne reste rien à
 * charge : le champ, masqué, ne garde pas un texte que personne ne voit plus.
 */
export function syncFinancementResteACharge(form: UseFormReturn<FormationFormData>): void {
  if (!shouldClearFinancementResteACharge(form.getValues())) return;
  form.setValue(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE, "");
  form.clearErrors(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE);
}
