import { useWatch, type UseFormReturn } from "react-hook-form";

import type { UseEditableListResult } from "../../hooks/use-editable-list";
import type { Financement } from "../domain/financement";
import { computeRecapitulatif, hasResteACharge, type Recapitulatif } from "../domain/recapitulatif";
import { FORMATION_FIELD, type FormationFormData } from "../schema";
import { useFinancements } from "./use-financements";

/** Ce que renvoie `useCoutFinancement` : les financements, le récapitulatif et ce qui en dépend. */
export interface UseCoutFinancementResult {
  /** Les financements demandés : leur liste, leur carte de saisie et leur suppression. */
  financements: UseEditableListResult<Financement>;
  recapitulatif: Recapitulatif;
  /** Vrai tant qu'il reste quelque chose à charge : « Comment financerez-vous le reste à charge ? » s'affiche. */
  hasResteACharge: boolean;
  /** À appeler quand un montant vient d'être saisi : vide le financement du reste à charge s'il ne reste rien. */
  syncFinancementResteACharge: () => void;
}

/**
 * « Coût et financement » : les financements demandés et le récapitulatif, recalculé pendant la
 * saisie des frais et à chaque financement validé, modifié ou supprimé.
 */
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

  const financements = useFinancements(form, syncFinancementResteACharge);

  return {
    financements,
    recapitulatif,
    hasResteACharge: hasResteACharge(recapitulatif),
    syncFinancementResteACharge,
  };
}
