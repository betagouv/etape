import { useId, type KeyboardEventHandler, type ReactNode } from "react";
import { Controller, useWatch, type Control, type FieldValues } from "react-hook-form";

import { Card, CardDescription, CardTitle } from "@etape/ui/components/card";
import { FormField } from "@etape/ui/components/form-field";
import { FormSelect } from "@etape/ui/components/form-select";
import { Input } from "@etape/ui/components/input";
import { useFocusLeave } from "@etape/ui/hooks/use-focus-leave";

import {
  DEMARCHE_FIELD_LABEL,
  isPrecisionRequired,
  PIECES_DEMARCHE_DESCRIPTION,
} from "../domain/demarche";
import { LONGUEUR_MAX_TEXTE } from "../domain/longueur-max-texte";
import type { DemarchesFieldNames } from "../demarches-list-binding";
import { CharacterCountField } from "./character-count-field";
import {
  PiecesJustificativesField,
  PiecesJustificativesHeader,
} from "./pieces-justificatives-field";

/** La carte de saisie : son titre, sa surbrillance et ce qu'Entrée fait dans son champ d'une ligne. */
export interface DemarcheFieldsCard {
  title: string;
  /** Vrai quand la carte vient de s'ouvrir, jusqu'à ce que le focus la quitte (maquette 13). */
  isHighlighted: boolean;
  onFocusLeave: () => void;
  /** Entrée valide la démarche, au lieu d'envoyer tout le volet. */
  validateOnEnter: KeyboardEventHandler<HTMLInputElement>;
}

/** Ce que reçoit `DemarcheFields` : le formulaire du volet et ses champs, les types proposés, la carte de saisie et ses boutons. */
export interface DemarcheFieldsProps<TFieldValues extends FieldValues, TType extends string> {
  control: Control<TFieldValues>;
  fields: DemarchesFieldNames<TFieldValues, TType>;
  /** Le libellé de chaque type de la liste du volet, dans l'ordre d'affichage. */
  typeLabels: Record<TType, string>;
  card: DemarcheFieldsCard;
  /** Les boutons du bas de la carte : `FormCardActions`. */
  children: ReactNode;
}

/** La démarche en cours de saisie : son type, précisé pour « Autre », ce qu'elle a apporté et ses justificatifs. */
export function DemarcheFields<TFieldValues extends FieldValues, TType extends string>({
  control,
  fields,
  typeLabels,
  card,
  children,
}: DemarcheFieldsProps<TFieldValues, TType>) {
  const focusLeave = useFocusLeave(card.onFocusLeave);
  const titleId = useId();
  const typeDemarche = useWatch({ control, name: fields.typeDemarche });

  return (
    <Card
      variant="form"
      role="group"
      aria-labelledby={titleId}
      data-highlighted={card.isHighlighted}
      {...focusLeave}
    >
      <div className="flex flex-col gap-2">
        <CardTitle variant="label" asChild>
          <h4 id={titleId}>{card.title}</h4>
        </CardTitle>
        <CardDescription>
          Vous pourrez déposer les comptes-rendus de vos démarches dans «&nbsp;Mes documents&nbsp;».
        </CardDescription>
      </div>

      <div className="flex flex-col gap-5">
        <FormSelect
          name={fields.typeDemarche}
          control={control}
          label={DEMARCHE_FIELD_LABEL.typeDemarche}
          required
          options={typeLabels}
        />

        {isPrecisionRequired(typeDemarche) && (
          <FormField
            name={fields.precisionTypeDemarche}
            control={control}
            label={DEMARCHE_FIELD_LABEL.precisionTypeDemarche}
            required
            render={({ field, attributes }) => (
              <Input {...field} {...attributes} onKeyDown={card.validateOnEnter} />
            )}
          />
        )}

        <CharacterCountField
          name={fields.apportDemarche}
          control={control}
          label={DEMARCHE_FIELD_LABEL.apportDemarche}
          required
          description="Ce que vous avez appris sur vous ou sur votre projet."
          maxLength={LONGUEUR_MAX_TEXTE}
        />

        <Controller
          name={fields.piecesJustificatives}
          control={control}
          render={({ field }) => (
            <PiecesJustificativesField pieces={field.value} onChange={field.onChange}>
              <PiecesJustificativesHeader
                title={DEMARCHE_FIELD_LABEL.piecesJustificatives}
                description={PIECES_DEMARCHE_DESCRIPTION}
              />
            </PiecesJustificativesField>
          )}
        />
      </div>

      {children}
    </Card>
  );
}
