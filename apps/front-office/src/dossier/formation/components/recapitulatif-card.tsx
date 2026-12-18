import { useId } from "react";

import {
  Card,
  CardDetail,
  CardDetailLabel,
  CardDetails,
  CardDetailValue,
  CardTitle,
} from "@etape/ui/components/card";
import { Separator } from "@etape/ui/components/separator";

import { formatMontant } from "../domain/montant";
import type { Recapitulatif } from "../domain/recapitulatif";

/** Ce que reçoit `RecapitulatifCard` : les trois montants à afficher. */
export interface RecapitulatifCardProps {
  recapitulatif: Recapitulatif;
}

/** Le récapitulatif de « Coût et financement » : le coût, les financements demandés et ce qui reste à charge (maquette 01). */
export function RecapitulatifCard({ recapitulatif }: RecapitulatifCardProps) {
  const titleId = useId();
  const { coutTotalFormation, totalFinancements, resteACharge } = recapitulatif;

  return (
    <Card variant="secondary" role="group" aria-labelledby={titleId}>
      <CardTitle variant="label" asChild>
        <h4 id={titleId}>Récapitulatif</h4>
      </CardTitle>
      <Separator />
      <CardDetails>
        <CardDetail variant="amount">
          <CardDetailLabel>Coût total de la formation</CardDetailLabel>
          <CardDetailValue>{formatMontant(coutTotalFormation)}</CardDetailValue>
        </CardDetail>
        <CardDetail variant="amount">
          <CardDetailLabel>Financements demandés</CardDetailLabel>
          <CardDetailValue>{formatMontant(totalFinancements)}</CardDetailValue>
        </CardDetail>
      </CardDetails>
      <Separator />
      <CardDetails>
        <CardDetail variant="total">
          <CardDetailLabel>Reste à votre charge</CardDetailLabel>
          <CardDetailValue>{formatMontant(resteACharge)}</CardDetailValue>
        </CardDetail>
      </CardDetails>
    </Card>
  );
}
