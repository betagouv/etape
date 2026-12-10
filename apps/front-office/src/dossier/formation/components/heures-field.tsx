import type { Control } from "react-hook-form";

import { FormField } from "@etape/ui/components/form-field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@etape/ui/components/input-group";

import { FORMATION_FIELD, FORMATION_FIELD_LABEL, type FormationFormData } from "../schema";

/** Un champ du volet saisi en heures. */
type HeuresFieldName =
  typeof FORMATION_FIELD.DUREE_FORMATION | typeof FORMATION_FIELD.HEURES_PAR_SEMAINE;

/** Ce que reçoit `HeuresField` : le champ, le contrôle du formulaire et l'aide sous le libellé. */
export interface HeuresFieldProps {
  name: HeuresFieldName;
  control: Control<FormationFormData>;
  description: string;
}

/** Un nombre d'heures, suivi de l'unité « heures » dans le champ (durée totale, heures par semaine). */
export function HeuresField({ name, control, description }: HeuresFieldProps) {
  return (
    <FormField
      name={name}
      control={control}
      label={
        <>
          {FORMATION_FIELD_LABEL[name]}
          {/* L'unité, écrite dans le champ, ne fait pas partie de son nom : on la redit au lecteur d'écran. */}
          <span className="sr-only"> (en heures)</span>
        </>
      }
      required
      description={description}
      render={({ field, attributes }) => (
        <InputGroup>
          <InputGroupInput {...field} {...attributes} inputMode="numeric" />
          <InputGroupAddon align="inline-end" aria-hidden="true">
            heures
          </InputGroupAddon>
        </InputGroup>
      )}
    />
  );
}
