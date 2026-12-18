import type { KeyboardEventHandler, ReactNode } from "react";
import type { Control } from "react-hook-form";
import { EuroIcon } from "lucide-react";

import { FormField } from "@etape/ui/components/form-field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@etape/ui/components/input-group";

import { FORMATION_FIELD, FORMATION_FIELD_LABEL, type FormationFormData } from "../schema";

/** Les unités dans lesquelles un nombre du volet se saisit. */
const UNIT = {
  HEURES: "heures",
  EUROS: "euros",
} as const;

type Unit = (typeof UNIT)[keyof typeof UNIT];

/** Un champ du volet saisi en nombre, avec son unité. */
type UnitFieldName =
  | typeof FORMATION_FIELD.DUREE_FORMATION
  | typeof FORMATION_FIELD.HEURES_PAR_SEMAINE
  | typeof FORMATION_FIELD.FRAIS_PEDAGOGIQUES
  | typeof FORMATION_FIELD.FRAIS_INSCRIPTION
  | typeof FORMATION_FIELD.MONTANT_DEMANDE;

const UNIT_BY_FIELD: Record<UnitFieldName, Unit> = {
  [FORMATION_FIELD.DUREE_FORMATION]: UNIT.HEURES,
  [FORMATION_FIELD.HEURES_PAR_SEMAINE]: UNIT.HEURES,
  [FORMATION_FIELD.FRAIS_PEDAGOGIQUES]: UNIT.EUROS,
  [FORMATION_FIELD.FRAIS_INSCRIPTION]: UNIT.EUROS,
  [FORMATION_FIELD.MONTANT_DEMANDE]: UNIT.EUROS,
};

interface UnitDisplay {
  /** Ce qui suit la saisie, dans le champ. */
  addon: ReactNode;
  /** L'unité, dessinée dans le champ, ne fait pas partie de son nom : on la dit au lecteur d'écran. */
  accessibleLabel: string;
}

const UNIT_DISPLAY: Record<Unit, UnitDisplay> = {
  [UNIT.HEURES]: { addon: "heures", accessibleLabel: "en heures" },
  [UNIT.EUROS]: { addon: <EuroIcon aria-hidden="true" />, accessibleLabel: "en euros" },
};

/** Ce que reçoit `UnitField` : le champ, le contrôle du formulaire, l'aide sous le libellé, ce qui suit la saisie et ce qui suit une touche. */
export interface UnitFieldProps {
  name: UnitFieldName;
  control: Control<FormationFormData>;
  description: string;
  required?: boolean;
  /** Appelé quand on quitte le champ, une fois son contrôle lancé. */
  onLeave?: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}

/**
 * Un nombre entier suivi de son unité dans le champ : des heures (durée totale, heures par
 * semaine) ou des euros (frais pédagogiques, frais d'inscription, montant demandé à un
 * financeur). L'unité se déduit du champ.
 */
export function UnitField({
  name,
  control,
  description,
  required,
  onLeave,
  onKeyDown,
}: UnitFieldProps) {
  const { addon, accessibleLabel } = UNIT_DISPLAY[UNIT_BY_FIELD[name]];

  return (
    <FormField
      name={name}
      control={control}
      label={
        <>
          {FORMATION_FIELD_LABEL[name]}
          <span className="sr-only"> ({accessibleLabel})</span>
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
          <InputGroupAddon align="inline-end" aria-hidden="true">
            {addon}
          </InputGroupAddon>
        </InputGroup>
      )}
    />
  );
}
