import {
  computeCoutTotalFormation,
  computeResteACharge,
  computeTotalFinancements,
} from "./montant";

/** Ce dont dépend le récapitulatif de « Coût et financement », tel que le formulaire le porte. */
export interface RecapitulatifValues {
  fraisPedagogiques: string;
  fraisInscription: string;
}

/** Les trois montants du récapitulatif, en euros. */
export interface Recapitulatif {
  coutTotalFormation: number;
  totalFinancements: number;
  resteACharge: number;
}

/** Le récapitulatif tel qu'il se lit pendant la saisie : un montant vide ou illisible compte pour 0. */
export function computeRecapitulatif({
  fraisPedagogiques,
  fraisInscription,
}: RecapitulatifValues): Recapitulatif {
  const coutTotalFormation = computeCoutTotalFormation(fraisPedagogiques, fraisInscription);
  // Les financements arrivent avec leur liste : d'ici là, rien n'est demandé.
  const totalFinancements = computeTotalFinancements([]);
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
