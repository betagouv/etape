import { useWatch, type UseFormReturn } from "react-hook-form";

import { RemoteSearchEntryField } from "../../components/remote-search-entry-field";
import { ORGANISME_FORMATION_SEARCH } from "../organisme-formation-search-definition";
import { FORMATION_FIELD, ORGANISME_FORMATION_FIELDS, type FormationFormData } from "../schema";
import { OrganismeFormationCard } from "./organisme-formation-card";
import { OrganismeFormationManualFields } from "./organisme-formation-manual-fields";
import { OrganismeFormationOption } from "./organisme-formation-option";

/** Ce que reçoit `OrganismeFormationField` : le formulaire du volet. */
export interface OrganismeFormationFieldProps {
  form: UseFormReturn<FormationFormData>;
}

/** La recherche dans la liste publique, la carte de l'organisme choisi, ou la saisie manuelle. */
export function OrganismeFormationField({ form }: OrganismeFormationFieldProps) {
  const { control, setValue, clearErrors } = form;
  const mode = useWatch({ control, name: FORMATION_FIELD.ORGANISME_FORMATION_ENTRY_MODE });
  const organismeFormation = useWatch({ control, name: FORMATION_FIELD.ORGANISME_FORMATION });

  return (
    <RemoteSearchEntryField
      control={control}
      name={FORMATION_FIELD.ORGANISME_FORMATION}
      search={{
        definition: ORGANISME_FORMATION_SEARCH,
        renderOption: (item) => <OrganismeFormationOption organismeFormation={item} />,
      }}
      entry={{
        mode,
        item: organismeFormation,
        fields: ORGANISME_FORMATION_FIELDS,
        clearErrors,
        setMode: (nextMode) => setValue(FORMATION_FIELD.ORGANISME_FORMATION_ENTRY_MODE, nextMode),
        setItem: (item, options) => setValue(FORMATION_FIELD.ORGANISME_FORMATION, item, options),
      }}
      renderCard={(item, cardControl) => (
        <OrganismeFormationCard organismeFormation={item} {...cardControl} />
      )}
      renderManualFields={(manualFieldsControl) => (
        <OrganismeFormationManualFields control={control} {...manualFieldsControl} />
      )}
    />
  );
}
