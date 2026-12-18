import { CardTitleValue } from "@etape/ui/components/card";

import {
  findFinancementIntitule,
  formatFinancementLabel,
  type Financement,
} from "../domain/financement";

/** Ce que reçoit `FinancementTitle` : le rang du financement validé dans la liste, à partir de 0, et ce financement. */
export interface FinancementTitleProps {
  index: number;
  financement: Financement;
}

/** « Financement 1 : Compte personnel de formation (CPF) », à poser dans un `CardTitle` en variante `label` (maquette 13). */
export function FinancementTitle({ index, financement }: FinancementTitleProps) {
  return (
    <>
      {formatFinancementLabel(index)} :{" "}
      <CardTitleValue>{findFinancementIntitule(financement)}</CardTitleValue>
    </>
  );
}
