import type { FormFieldAttributes } from "@etape/ui/components/form-field";
import { Input } from "@etape/ui/components/input";

import { formatInputValue } from "@/lib/format-input";
import { formatSiret } from "../domain/format-siret";
import { isDigit } from "../domain/is-digit";
import type { FieldControl } from "./field-control";

/** Ce que reçoit `SiretInput` : le champ du formulaire et les attributs que lui donne `FormField`. */
export interface SiretInputProps {
  field: FieldControl<HTMLInputElement>;
  attributes: FormFieldAttributes;
}

/** Un SIRET, groupé pendant la saisie : SIREN par trois chiffres, puis NIC. */
export function SiretInput({ field, attributes }: SiretInputProps) {
  return (
    <Input
      {...field}
      {...attributes}
      inputMode="numeric"
      onChange={(e) => field.onChange(formatInputValue(e, field.value, formatSiret, isDigit))}
    />
  );
}
