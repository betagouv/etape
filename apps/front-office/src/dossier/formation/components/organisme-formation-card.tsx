import type { OrganismeFormation } from "@etape/api-contract";
import { BadgeCheckIcon, FileDigitIcon, HashIcon, MapPinnedIcon } from "lucide-react";

import { SelectionCard } from "@etape/ui/components/selection-card";

import { formatSiret } from "../../domain/format-siret";
import { formatAdresseOrganismeFormation } from "../domain/adresse-organisme-formation";
import { formatQualiopi } from "../domain/qualiopi";

/** Ce que reçoit `OrganismeFormationCard` : l'organisme choisi et de quoi en changer. */
export interface OrganismeFormationCardProps {
  organismeFormation: OrganismeFormation;
  /** Vrai quand la carte vient d'être choisie : le focus passe au bouton, le champ ayant disparu. */
  isFocusRequested: boolean;
  onChange: () => void;
}

/** L'organisme de formation choisi, tel que la liste publique le décrit. */
export function OrganismeFormationCard({
  organismeFormation,
  isFocusRequested,
  onChange,
}: OrganismeFormationCardProps) {
  return (
    <SelectionCard
      title={organismeFormation.denomination}
      // L'adresse peut manquer et tous les organismes ne sont pas certifiés : `null`, sans ligne.
      details={[
        {
          Icon: MapPinnedIcon,
          label: "Adresse",
          value: formatAdresseOrganismeFormation(organismeFormation),
        },
        { Icon: FileDigitIcon, label: "SIRET", value: formatSiret(organismeFormation.siret) },
        {
          Icon: HashIcon,
          label: "N° de déclaration d’activité",
          value: organismeFormation.numeroDeclarationActivite,
        },
        { Icon: BadgeCheckIcon, label: "Qualiopi", value: formatQualiopi(organismeFormation) },
      ]}
      source="Informations issues de la liste publique des organismes de formation"
      changeButton={{ label: "Changer d’organisme", isFocusRequested, onClick: onChange }}
    />
  );
}
