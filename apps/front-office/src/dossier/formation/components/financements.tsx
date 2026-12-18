import { Fragment, useId } from "react";
import type { Control } from "react-hook-form";
import { PlusIcon } from "lucide-react";

import { Button } from "@etape/ui/components/button";
import { FieldDescription, FieldLegend, FieldSet } from "@etape/ui/components/field";
import { FormCardActions } from "@etape/ui/components/form-card-actions";
import { StatusRegion } from "@etape/ui/components/status-region";

import type { UseEditableListResult } from "../../hooks/use-editable-list";
import {
  EDIT_BLOCKED_MESSAGE,
  formatFinancementLabel,
  MAX_FINANCEMENTS_MESSAGE,
  type Financement,
} from "../domain/financement";
import type { FormationFormData } from "../schema";
import { FinancementCard } from "./financement-card";
import { FinancementFields } from "./financement-fields";
import { FinancementRemovalDialog } from "./financement-removal-dialog";

/** Ce que reçoit `Financements` : le formulaire du volet et l'état de ses financements. */
export interface FinancementsProps {
  control: Control<FormationFormData>;
  /** Ce que rend `useFinancements`, appelé par la section. */
  state: UseEditableListResult<Financement>;
}

/**
 * Les financements demandés : ceux qui sont validés, puis la carte de saisie ou le bouton qui en
 * ouvre une (maquettes 01, 10 et 13). Un financement qu'on modifie redevient carte de saisie, à
 * sa place ; sa corbeille ouvre la fenêtre de confirmation.
 */
export function Financements({ control, state }: FinancementsProps) {
  const descriptionId = useId();
  const limitId = useId();
  const { announcement, current, list, removalDialog } = state;
  const { addButtonRef } = list;
  const hasFinancements = list.items.length > 0;

  // Une seule saisie à la fois : à la place du financement qu'elle modifie, ou après les autres.
  const currentFinancementCard = current.isOpen && (
    <FinancementFields
      control={control}
      card={{
        title: formatFinancementLabel(current.index),
        isHighlighted: current.isHighlighted,
        onFocusLeave: current.removeHighlight,
        validateOnEnter: current.validateOnEnter,
      }}
    >
      <FormCardActions
        validateLabel="Valider le financement"
        isFilled={current.isFilled}
        onValidate={current.validate}
        cancel={{ label: "Annuler", onClick: current.cancel }}
      />
    </FinancementFields>
  );

  const addButton = !current.isOpen && (
    <div className="flex flex-col items-start gap-2">
      {/* Au maximum, le bouton reste atteignable et dit pourquoi il n'ajoute plus rien. */}
      <Button
        ref={addButtonRef}
        type="button"
        variant="outline"
        aria-disabled={!list.canAdd}
        aria-describedby={list.canAdd ? undefined : limitId}
        onClick={list.add}
      >
        <PlusIcon aria-hidden="true" className="size-5" />
        Ajouter un financement
      </Button>
      {!list.canAdd && <FieldDescription id={limitId}>{MAX_FINANCEMENTS_MESSAGE}</FieldDescription>}
    </div>
  );

  return (
    <>
      {/* `min-w-0` : un `fieldset` ne rétrécit pas sous son contenu, il ferait déborder la page sur mobile. */}
      <FieldSet className="min-w-0 gap-3" aria-describedby={descriptionId}>
        <FieldLegend variant="label">
          Comment envisagez-vous de financer votre formation ?
        </FieldLegend>
        {/* Sans financement, le bouton suit l'aide à 8 px (maquette 01) ; ensuite il ferme la liste, à 12 px (maquette 13). */}
        <div className="flex flex-col gap-2">
          <FieldDescription id={descriptionId}>
            CPF, France Travail etc. Indiquez aussi les demandes en cours ou à venir.
          </FieldDescription>
          {!hasFinancements && addButton}
        </div>

        {list.items.map((financement, index) =>
          financement.id === current.itemId ? (
            <Fragment key={financement.id}>{currentFinancementCard}</Fragment>
          ) : (
            <FinancementCard
              key={financement.id}
              index={index}
              financement={financement}
              edit={{
                onClick: () => list.edit(financement),
                isDisabled: current.isOpen,
                notice: financement.id === list.blockedItemId ? EDIT_BLOCKED_MESSAGE : undefined,
                buttonRef: list.registerEditButton(financement.id),
              }}
              remove={{
                onClick: () => removalDialog.requestRemoval(financement),
                buttonRef: removalDialog.registerRemoveButton(financement.id),
              }}
            />
          ),
        )}

        {current.itemId === null && currentFinancementCard}

        {hasFinancements && addButton}
      </FieldSet>
      <FinancementRemovalDialog
        isOpen={removalDialog.isRemovalOpen}
        removal={removalDialog.removal}
        onCancel={removalDialog.cancelRemoval}
        onConfirm={removalDialog.confirmRemoval}
        onCloseFocus={removalDialog.restoreFocusAfterRemoval}
      />
      <StatusRegion message={announcement} />
    </>
  );
}
