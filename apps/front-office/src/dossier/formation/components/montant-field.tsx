import type { KeyboardEventHandler } from "react";
import type { Control } from "react-hook-form";
import { EuroIcon } from "lucide-react";

import { FormField } from "@etape/ui/components/form-field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@etape/ui/components/input-group";

import { FORMATION_FIELD, FORMATION_FIELD_LABEL, type FormationFormData } from "../schema";

/** Un champ du volet saisi en euros. */
type MontantFieldName =
  | typeof FORMATION_FIELD.FRAIS_PEDAGOGIQUES
  | typeof FORMATION_FIELD.FRAIS_INSCRIPTION
  | typeof FORMATION_FIELD.MONTANT_DEMANDE;

/** Ce que reçoit `MontantField` : le champ, le contrôle du formulaire, l'aide sous le libellé, ce qui suit la saisie et ce qui suit une touche. */
export interface MontantFieldProps {
  name: MontantFieldName;
  control: Control<FormationFormData>;
  description: string;
  required?: boolean;
  /** Appelé quand on quitte le champ, une fois son contrôle lancé. */
  onLeave?: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}

/** Un montant en euros entiers, suivi du symbole « € » dans le champ (frais pédagogiques, frais d'inscription, montant demandé à un financeur). */
export function MontantField({
  name,
  control,
  description,
  required,
  onLeave,
  onKeyDown,
}: MontantFieldProps) {
  return (
    <FormField
      name={name}
      control={control}
      label={
        <>
          {FORMATION_FIELD_LABEL[name]}
          {/* L'unité, dessinée dans le champ, ne fait pas partie de son nom : on la dit au lecteur d'écran. */}
          <span className="sr-only"> (en euros)</span>
        </>
      }
      required={required}
      description={description}
      render={({ field, attributes }) => (
        <InputGroup>
          <InputGroupInput
            {...field}
            {...attributes}
            inputMode="numeric"
            onKeyDown={onKeyDown}
            onBlur={() => {
              field.onBlur();
              onLeave?.();
            }}
          />
          <InputGroupAddon align="inline-end">
            <EuroIcon aria-hidden="true" />
          </InputGroupAddon>
        </InputGroup>
      )}
    />
  );
}
