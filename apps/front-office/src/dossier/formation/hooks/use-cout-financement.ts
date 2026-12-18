import { useWatch, type UseFormReturn } from "react-hook-form";

import type { UseEditableListResult } from "../../hooks/use-editable-list";
import type { Financement } from "../domain/financement";
import { computeRecapitulatif, hasResteACharge, type Recapitulatif } from "../domain/recapitulatif";
import type { FormationFormData } from "../schema";
import { syncFinancementResteACharge } from "../sync-financement-reste-a-charge";
import { useFinancements } from "./use-financements";

/** Ce que renvoie `useCoutFinancement` : les financements, le récapitulatif et ce qui en dépend. */
export interface UseCoutFinancementResult {
  /** Les financements demandés : leur liste, leur carte de saisie et leur suppression. */
  financements: UseEditableListResult<Financement>;
  recapitulatif: Recapitulatif;
  /** Vrai tant qu'il reste quelque chose à charge : « Comment financerez-vous le reste à charge ? » s'affiche. */
  hasResteACharge: boolean;
  /** À appeler quand on quitte un montant : vide le financement du reste à charge si les financements couvrent le coût. */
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

  // À la sortie du champ, pas à chaque frappe : écrire « 6000 » passe par « 6 », sous les financements validés.
  const syncResteACharge = (): void => syncFinancementResteACharge(form);

  const financements = useFinancements(form, syncResteACharge);

  return {
    financements,
    recapitulatif,
    hasResteACharge: hasResteACharge(recapitulatif),
    syncFinancementResteACharge: syncResteACharge,
  };
}
