import { useWatch, type UseFormReturn } from "react-hook-form";

import { computeRecapitulatif, hasResteACharge, type Recapitulatif } from "../domain/recapitulatif";
import { FORMATION_FIELD, type FormationFormData } from "../schema";

/** Ce que renvoie `useCoutFinancement` : le récapitulatif et ce qui en dépend. */
export interface UseCoutFinancementResult {
  recapitulatif: Recapitulatif;
  /** Vrai tant qu'il reste quelque chose à charge : « Comment financerez-vous le reste à charge ? » s'affiche. */
  hasResteACharge: boolean;
  /** À appeler quand un montant vient d'être saisi : vide le financement du reste à charge s'il ne reste rien. */
  syncFinancementResteACharge: () => void;
}

/** Le récapitulatif de « Coût et financement », recalculé pendant la saisie des montants. */
export function useCoutFinancement(
  form: UseFormReturn<FormationFormData>,
): UseCoutFinancementResult {
  const recapitulatif = useWatch({ control: form.control, compute: computeRecapitulatif });

  // À la sortie du champ, pas à chaque frappe : effacer « 6000 » pour écrire « 7000 » passe par 0 €.
  const syncFinancementResteACharge = (): void => {
    if (hasResteACharge(computeRecapitulatif(form.getValues()))) return;
    form.setValue(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE, "");
    form.clearErrors(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE);
  };

  return {
    recapitulatif,
    hasResteACharge: hasResteACharge(recapitulatif),
    syncFinancementResteACharge,
  };
}
