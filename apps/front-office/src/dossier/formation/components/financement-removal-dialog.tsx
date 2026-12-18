import { Trash2Icon } from "lucide-react";

import { ConfirmationDialog } from "@etape/ui/components/confirmation-dialog";

import { RemovalPreviewCard } from "../../components/removal-preview-card";
import type { ListRemoval } from "../../hooks/use-list-removal";
import { REMOVAL_MESSAGE, REMOVAL_TITLE, type Financement } from "../domain/financement";
import { FinancementDetails } from "./financement-details";
import { FinancementTitle } from "./financement-title";

/** Ce que reçoit `FinancementRemovalDialog` : la suppression à confirmer et ses trois issues. */
export interface FinancementRemovalDialogProps {
  isOpen: boolean;
  /** Gardée après la fermeture, le temps que la fenêtre disparaisse. */
  removal: ListRemoval<Financement> | null;
  onCancel: () => void;
  onConfirm: () => void;
  /** Le focus retenu par la fenêtre se place à sa fermeture. */
  onCloseFocus: () => void;
}

/** La fenêtre qui confirme la suppression d'un financement, la même que pour une démarche : elle le montre, avec son montant et l'état de sa demande, avant de le supprimer (maquette 13 bis). */
export function FinancementRemovalDialog({
  isOpen,
  removal,
  onCancel,
  onConfirm,
  onCloseFocus,
}: FinancementRemovalDialogProps) {
  const items = removal?.items ?? [];

  return (
    <ConfirmationDialog
      isOpen={isOpen}
      text={{ title: REMOVAL_TITLE, description: REMOVAL_MESSAGE }}
      cancel={{ label: "Annuler", onClick: onCancel }}
      confirm={{
        label: "Supprimer",
        icon: <Trash2Icon aria-hidden="true" className="size-5" />,
        variant: "destructive",
        onClick: onConfirm,
      }}
      onCloseFocus={onCloseFocus}
    >
      <ul className="flex flex-col gap-3">
        {items.map(({ item: financement, index }) => (
          <RemovalPreviewCard
            key={financement.id}
            title={<FinancementTitle index={index} financement={financement} />}
          >
            <FinancementDetails financement={financement} />
          </RemovalPreviewCard>
        ))}
      </ul>
    </ConfirmationDialog>
  );
}
