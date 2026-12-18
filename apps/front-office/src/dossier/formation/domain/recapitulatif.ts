import {
  computeCoutTotalFormation,
  computeResteACharge,
  computeTotalFinancements,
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
