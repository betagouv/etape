import type { ComponentProps } from "react";
import { MailIcon } from "lucide-react";

import type { FormFieldAttributes } from "@etape/ui/components/form-field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@etape/ui/components/input-group";

import type { FieldControl } from "./field-control";

/** Ce que reçoit `EmailInput` : le champ du formulaire et les attributs que lui donne `FormField`. */
export interface EmailInputProps {
  field: FieldControl<HTMLInputElement>;
  attributes: FormFieldAttributes;
  size?: ComponentProps<typeof InputGroup>["size"];
  /** `off` pour l'adresse d'un tiers. */
  autoComplete?: ComponentProps<"input">["autoComplete"];
}

/** Une adresse e-mail, avec son enveloppe. */
export function EmailInput({ field, attributes, size, autoComplete }: EmailInputProps) {
  return (
    <InputGroup size={size}>
      <InputGroupAddon>
        <MailIcon aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        {...field}
        {...attributes}
        type="email"
        autoComplete={autoComplete}
        onChange={(event) => field.onChange(event.target.value)}
      />
    </InputGroup>
  );
}
