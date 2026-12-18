import { useId, type KeyboardEventHandler, type ReactNode } from "react";
import { useWatch, type Control } from "react-hook-form";

import { Card, CardTitle } from "@etape/ui/components/card";
import { FormField } from "@etape/ui/components/form-field";
import { FormRadioGroup } from "@etape/ui/components/form-radio-group";
import { FormSelect } from "@etape/ui/components/form-select";
import { Input } from "@etape/ui/components/input";
import { useFocusLeave } from "@etape/ui/hooks/use-focus-leave";

import {
  FINANCEUR_LABEL,
  isPrecisionFinanceurRequired,
  STATUT_DEMANDE_LABEL,
} from "../domain/financement";
import { FORMATION_FIELD, FORMATION_FIELD_LABEL, type FormationFormData } from "../schema";
import { MontantField } from "./montant-field";

/** La carte de saisie : son titre, sa surbrillance et ce qu'Entrée fait dans ses champs d'une ligne. */
export interface FinancementFieldsCard {
  title: string;
  /** Vrai quand la carte vient de s'ouvrir, jusqu'à ce que le focus la quitte. */
  isHighlighted: boolean;
  onFocusLeave: () => void;
  /** Entrée valide le financement, au lieu d'envoyer tout le volet. */
  validateOnEnter: KeyboardEventHandler<HTMLInputElement>;
}

/** Ce que reçoit `FinancementFields` : le formulaire du volet, la carte de saisie et ses boutons. */
export interface FinancementFieldsProps {
  control: Control<FormationFormData>;
  card: FinancementFieldsCard;
  /** Les boutons du bas de la carte : `FormCardActions`. */
  children: ReactNode;
}

/** Le financement en cours de saisie : son financeur, précisé pour « Autre », le montant demandé et où en est la demande (maquettes 10 et 11). */
export function FinancementFields({ control, card, children }: FinancementFieldsProps) {
  const focusLeave = useFocusLeave(card.onFocusLeave);
  const titleId = useId();
  const financeur = useWatch({ control, name: FORMATION_FIELD.FINANCEUR });

  return (
    <Card
      variant="form"
      role="group"
      aria-labelledby={titleId}
      data-highlighted={card.isHighlighted}
      {...focusLeave}
    >
      <CardTitle variant="label" asChild>
        <h4 id={titleId}>{card.title}</h4>
      </CardTitle>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormSelect
          name={FORMATION_FIELD.FINANCEUR}
          control={control}
          label={FORMATION_FIELD_LABEL[FORMATION_FIELD.FINANCEUR]}
          required
          options={FINANCEUR_LABEL}
        />

        <MontantField
          name={FORMATION_FIELD.MONTANT_DEMANDE}
          control={control}
          description="Le montant demandé à ce financeur"
          required
          onKeyDown={card.validateOnEnter}
        />
      </div>

      {isPrecisionFinanceurRequired(financeur) && (
        <FormField
          name={FORMATION_FIELD.PRECISION_FINANCEUR}
          control={control}
          label={FORMATION_FIELD_LABEL[FORMATION_FIELD.PRECISION_FINANCEUR]}
          required
          description="Par exemple : une aide de votre commune ou d’une association"
          render={({ field, attributes }) => (
            <Input {...field} {...attributes} onKeyDown={card.validateOnEnter} />
          )}
        />
      )}

      <FormRadioGroup
        name={FORMATION_FIELD.STATUT_DEMANDE}
        control={control}
        label={FORMATION_FIELD_LABEL[FORMATION_FIELD.STATUT_DEMANDE]}
        options={STATUT_DEMANDE_LABEL}
      />

      {children}
    </Card>
  );
}
