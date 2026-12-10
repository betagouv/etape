import type { OrganismeFormation } from "@etape/api-contract";

import { ComboboxOptionDetail, ComboboxOptionTitle } from "@etape/ui/components/combobox";

import { formatSiret } from "../../domain/format-siret";
import { formatQualiopi } from "../domain/qualiopi";

/** Ce que reçoit `OrganismeFormationOption` : l'organisme de la ligne. */
export interface OrganismeFormationOptionProps {
  organismeFormation: OrganismeFormation;
}

/** Un organisme dans la liste des résultats de la recherche de l'organisme de formation. */
export function OrganismeFormationOption({ organismeFormation }: OrganismeFormationOptionProps) {
  const qualiopi = formatQualiopi(organismeFormation);

  return (
    <>
      <ComboboxOptionTitle>{organismeFormation.denomination}</ComboboxOptionTitle>
      {organismeFormation.adresse !== null && (
        <ComboboxOptionDetail label="Adresse">{organismeFormation.adresse}</ComboboxOptionDetail>
      )}
      <ComboboxOptionDetail label="SIRET">
        {formatSiret(organismeFormation.siret)}
      </ComboboxOptionDetail>
      <ComboboxOptionDetail label="N° de déclaration d’activité">
        {organismeFormation.numeroDeclarationActivite}
      </ComboboxOptionDetail>
      {qualiopi !== null && (
        <ComboboxOptionDetail label="Qualiopi">{qualiopi}</ComboboxOptionDetail>
      )}
    </>
  );
}
