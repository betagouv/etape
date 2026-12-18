import {
  computeCoutTotalFormation,
  computeResteACharge,
  computeTotalFinancements,
  isMontantUnreadable,
} from "./montant";
import type { Financement } from "./financement";

/** Ce dont dépend le récapitulatif de « Coût et financement », tel que le formulaire le porte. */
export interface RecapitulatifValues {
  fraisPedagogiques: string;
  fraisInscription: string;
  /** Les financements validés ; celui qu'on saisit ne compte pas (décision du 2026-12-16). */
  financements: readonly Pick<Financement, "montantDemande">[];
}

/** Les trois montants du récapitulatif, en euros. */
export interface Recapitulatif {
  coutTotalFormation: number;
  totalFinancements: number;
  resteACharge: number;
}

/**
 * Le récapitulatif tel qu'il se lit pendant la saisie : un montant vide ou illisible compte pour
 * 0. Tous les financements validés comptent, quel que soit le statut de leur demande ; celui
 * qu'on modifie garde son dernier montant validé (décision du 2026-12-18).
 */
export function computeRecapitulatif({
  fraisPedagogiques,
  fraisInscription,
  financements,
}: RecapitulatifValues): Recapitulatif {
  const coutTotalFormation = computeCoutTotalFormation(fraisPedagogiques, fraisInscription);
  const totalFinancements = computeTotalFinancements(
    financements.map(({ montantDemande }) => montantDemande),
  );
  return {
    coutTotalFormation,
    totalFinancements,
    resteACharge: computeResteACharge(coutTotalFormation, totalFinancements),
  };
}

/**
 * Vrai tant qu'il reste quelque chose à la charge du bénéficiaire : « Comment financerez-vous le
 * reste à charge ? » n'est affiché et exigé qu'alors.
 */
export function hasResteACharge({ resteACharge }: Recapitulatif): boolean {
  return resteACharge > 0;
}

/** Les champs du financement du reste à charge, demandés seulement s'il reste quelque chose à charge (maquette 13). */
export function findResteAChargeFields<TField>(
  values: RecapitulatifValues,
  fields: readonly TField[],
): readonly TField[] {
  return hasResteACharge(computeRecapitulatif(values)) ? fields : [];
}

/**
 * Vrai quand le texte du financement du reste à charge n'a plus lieu d'être : les financements
 * couvrent le coût saisi. Faux tant que le coût vaut 0 € ou qu'un des frais est illisible : des
 * frais vidés pour être corrigés, ou « 6000,50 », ne doivent pas effacer ce texte.
 */
export function shouldClearFinancementResteACharge(values: RecapitulatifValues): boolean {
  const { fraisPedagogiques, fraisInscription } = values;
  if (isMontantUnreadable(fraisPedagogiques) || isMontantUnreadable(fraisInscription)) return false;
  const recapitulatif = computeRecapitulatif(values);
  return recapitulatif.coutTotalFormation > 0 && !hasResteACharge(recapitulatif);
}
