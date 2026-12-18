import type { UseFormReturn } from "react-hook-form";

import {
  computeRecapitulatif,
  hasResteACharge,
  shouldClearFinancementResteACharge,
} from "./domain/recapitulatif";
import { FORMATION_FIELD, type FormationFormData } from "./schema";

/**
 * Quand il ne reste rien à charge, « Comment financerez-vous le reste à charge ? » est masqué :
 * son erreur est effacée. Son texte n'est vidé que si les financements couvrent le coût saisi ;
 * il est gardé tant que le coût vaut 0 €, et revient une fois les frais corrigés.
 */
export function syncFinancementResteACharge(form: UseFormReturn<FormationFormData>): void {
  const values = form.getValues();
  if (hasResteACharge(computeRecapitulatif(values))) return;
  form.clearErrors(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE);
  if (shouldClearFinancementResteACharge(values))
    form.setValue(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE, "");
}
