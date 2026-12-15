import type { ComponentProps } from "react";
import { PhoneIcon } from "lucide-react";

import type { FormFieldAttributes } from "@etape/ui/components/form-field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@etape/ui/components/input-group";

import { formatInputValue } from "@/lib/format-input";
import { formatTelephone } from "../domain/format-telephone";
import { isDigit } from "../domain/is-digit";
import type { FieldControl } from "./field-control";

/** Ce que reçoit `TelephoneInput` : le champ du formulaire et les attributs que lui donne `FormField`. */
export interface TelephoneInputProps {
  field: FieldControl<HTMLInputElement>;
  attributes: FormFieldAttributes;
  /** `tel-national` pour le téléphone du bénéficiaire, `off` pour celui d'un tiers. */
  autoComplete?: ComponentProps<"input">["autoComplete"];
}

/** Un téléphone français, groupé par deux chiffres pendant la saisie. */
export function TelephoneInput({ field, attributes, autoComplete }: TelephoneInputProps) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <PhoneIcon aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        {...field}
        {...attributes}
        type="tel"
        autoComplete={autoComplete}
        onChange={(e) => field.onChange(formatInputValue(e, field.value, formatTelephone, isDigit))}
      />
    </InputGroup>
  );
}
