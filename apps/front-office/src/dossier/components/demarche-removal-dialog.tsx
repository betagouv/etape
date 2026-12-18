import { Trash2Icon } from "lucide-react";

import { ConfirmationDialog } from "@etape/ui/components/confirmation-dialog";

import {
  findDemarcheIntitule,
  formatRemovalMessage,
  formatRemovalTitle,
  type Demarche,
} from "../domain/demarche";
import type { ListRemoval } from "../hooks/use-list-removal";
import { DemarcheTitle } from "./demarche-title";
import { RemovalPreviewCard } from "./removal-preview-card";

/** Ce que reçoit `DemarcheRemovalDialog` : la suppression à confirmer, les libellés des types du volet et ses trois issues. */
export interface DemarcheRemovalDialogProps<TType extends string> {
  isOpen: boolean;
  /** Gardée après la fermeture, le temps que la fenêtre disparaisse. */
  removal: ListRemoval<Demarche<TType>> | null;
  typeLabels: Record<TType, string>;
  onCancel: () => void;
  onConfirm: () => void;
  /** Le focus retenu par la fenêtre se place à sa fermeture. */
  onCloseFocus: () => void;
}

/**
 * La fenêtre qui confirme une suppression : elle montre chaque démarche concernée, avec ses
 * fichiers — une seule par la corbeille, toutes après un « non » (maquettes 15 et 14).
 */
export function DemarcheRemovalDialog<TType extends string>({
  isOpen,
  removal,
  typeLabels,
  onCancel,
  onConfirm,
  onCloseFocus,
}: DemarcheRemovalDialogProps<TType>) {
  const items = removal?.items ?? [];

  return (
    <ConfirmationDialog
      isOpen={isOpen}
      text={{
        title: formatRemovalTitle(items.length),
        description: formatRemovalMessage(items.length, removal?.isCurrentRemoved ?? false),
      }}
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
        {items.map(({ item: demarche, index }) => (
          <RemovalPreviewCard
            key={demarche.id}
            title={
              <DemarcheTitle index={index} intitule={findDemarcheIntitule(demarche, typeLabels)} />
            }
            pieces={demarche.piecesJustificatives}
          />
        ))}
      </ul>
    </ConfirmationDialog>
  );
}
