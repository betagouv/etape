import { parseInteger } from "@/lib/parse-integer";

const SPACES_PATTERN = /\s/g;

/**
 * Le montant saisi, en euros entiers ; les espaces entre les chiffres ne comptent pas
 * (« 6 000 »). `undefined` pour tout le reste : « 6000,50 », « 6000 € ».
 */
export function parseMontant(value: string): number | undefined {
  return parseInteger(value.replace(SPACES_PATTERN, ""));
}

/** « 6000 € » : sans séparateur de milliers (décision du 2026-12-16). */
export function formatMontant(montant: number): string {
  return `${montant}\u00a0€`;
}

/** Un montant vide ou illisible compte pour 0 : le total se lit pendant la saisie. */
function sumMontants(values: readonly string[]): number {
  return values.reduce((total, value) => total + (parseMontant(value) ?? 0), 0);
}

/** Le coût total de la formation : les frais pédagogiques, plus les frais d'inscription s'il y en a. */
export function computeCoutTotalFormation(
  fraisPedagogiques: string,
  fraisInscription: string,
): number {
  return sumMontants([fraisPedagogiques, fraisInscription]);
}

/** La somme des montants demandés aux financeurs, quel que soit le statut des demandes. */
export function computeTotalFinancements(montantsDemandes: readonly string[]): number {
  return sumMontants(montantsDemandes);
}

/** Ce qui reste à la charge du bénéficiaire ; 0 quand les financements dépassent le coût (pas de règle de la PO sur ce cas). */
export function computeResteACharge(coutTotalFormation: number, totalFinancements: number): number {
  return Math.max(coutTotalFormation - totalFinancements, 0);
}
