import type { Control } from "react-hook-form";
import { SearchIcon } from "lucide-react";

import { Button } from "@etape/ui/components/button";
import { FormField } from "@etape/ui/components/form-field";
import { Input } from "@etape/ui/components/input";

import { formatInputValue } from "@/lib/format-input";
import { formatCode } from "../../domain/format-code";
import { formatSiret } from "../../domain/format-siret";
import { isDigit } from "../../domain/is-digit";
import { FORMATION_FIELD, FORMATION_FIELD_LABEL, type FormationFormData } from "../schema";

/** Ce que reçoit `OrganismeFormationManualFields` : le contrôle du formulaire et le retour à la recherche. */
export interface OrganismeFormationManualFieldsProps {
  control: Control<FormationFormData>;
  /** Vrai à l'ouverture depuis la recherche : le focus passe au premier champ, la recherche ayant disparu. */
  isFocusRequested: boolean;
  onSearch: () => void;
}

/** L'organisme saisi à la main, quand la recherche dans la liste publique ne le trouve pas ou ne répond pas. */
export function OrganismeFormationManualFields({
  control,
  isFocusRequested,
  onSearch,
}: OrganismeFormationManualFieldsProps) {
  return (
    <div className="flex flex-col gap-5">
      <FormField
        name={FORMATION_FIELD.DENOMINATION_ORGANISME_FORMATION}
        control={control}
        label={FORMATION_FIELD_LABEL.denominationOrganismeFormation}
        required
        description="Telle qu’elle figure sur le devis"
        render={({ field, attributes }) => (
          <Input {...field} {...attributes} autoFocus={isFocusRequested} />
        )}
      />

      <FormField
        name={FORMATION_FIELD.ADRESSE_ORGANISME_FORMATION}
        control={control}
        label={FORMATION_FIELD_LABEL.adresseOrganismeFormation}
        required
        description="Telle qu’elle figure sur le devis"
        render={({ field, attributes }) => <Input {...field} {...attributes} />}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          name={FORMATION_FIELD.SIRET_ORGANISME_FORMATION}
          control={control}
          label={FORMATION_FIELD_LABEL.siretOrganismeFormation}
          required
          description="Les 14 chiffres qui figurent sur le devis ou la convention de formation"
          render={({ field, attributes }) => (
            <Input
              {...field}
              {...attributes}
              inputMode="numeric"
              onChange={(e) =>
                field.onChange(formatInputValue(e, field.value, formatSiret, isDigit))
              }
            />
          )}
        />

        <FormField
          name={FORMATION_FIELD.NUMERO_DECLARATION_ACTIVITE}
          control={control}
          label={FORMATION_FIELD_LABEL.numeroDeclarationActivite}
          description="Il figure sur le devis ou la convention, souvent en bas de page"
          render={({ field, attributes }) => (
            <Input
              {...field}
              {...attributes}
              onBlur={() => {
                field.onChange(formatCode(field.value));
                field.onBlur();
              }}
            />
          )}
        />
      </div>

      <FormField
        name={FORMATION_FIELD.DOMAINE_FORMATION}
        control={control}
        label={FORMATION_FIELD_LABEL.domaineFormation}
        description="Par exemple : comptabilité, logistique, petite enfance"
        render={({ field, attributes }) => <Input {...field} {...attributes} />}
      />

      <Button
        type="button"
        variant="link"
        size="lg"
        multiline
        className="self-start"
        onClick={onSearch}
      >
        <SearchIcon aria-hidden="true" />
        Rechercher dans la liste publique des organismes
      </Button>
    </div>
  );
}
