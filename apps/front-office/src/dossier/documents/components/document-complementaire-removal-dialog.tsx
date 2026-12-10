import { Trash2Icon } from "lucide-react";

import { ConfirmationDialog } from "@etape/ui/components/confirmation-dialog";

import { RemovalPreviewCard } from "../../components/removal-preview-card";
import {
  createEmptyCurrentDocumentComplementaire,
  formatDocumentTitle,
  formatRemovalMessage,
  REMOVAL_CONFIRM_LABEL,
  REMOVAL_KIND,
  REMOVAL_TITLE,
} from "../domain/document-complementaire";
import type { UseDocumentsComplementairesResult } from "../hooks/use-documents-complementaires";

/** Ce que reçoit `DocumentComplementaireRemovalDialog` : la fenêtre, telle que la section la tient. */
export interface DocumentComplementaireRemovalDialogProps {
  removalDialog: UseDocumentsComplementairesResult["removalDialog"];
}

/**
 * La fenêtre qui confirme la suppression d'un document complémentaire, par sa corbeille ou par
 * celle de son dernier fichier (maquette, écran 15) : elle montre le document et ses fichiers.
 */
export function DocumentComplementaireRemovalDialog({
  removalDialog,
}: DocumentComplementaireRemovalDialogProps) {
  const { removal } = removalDialog;
  const kind = removal?.kind ?? REMOVAL_KIND.DOCUMENT;
  const document = removal?.document ?? createEmptyCurrentDocumentComplementaire();

  return (
    <ConfirmationDialog
      isOpen={removalDialog.isRemovalOpen}
      text={{ title: REMOVAL_TITLE[kind], description: formatRemovalMessage(kind, document) }}
      cancel={{ label: "Annuler", onClick: removalDialog.cancelRemoval }}
      confirm={{
        label: REMOVAL_CONFIRM_LABEL,
        icon: <Trash2Icon aria-hidden="true" className="size-5" />,
        variant: "destructive",
        onClick: removalDialog.confirmRemoval,
      }}
      onCloseFocus={removalDialog.restoreFocusAfterRemoval}
    >
      <ul>
        <RemovalPreviewCard
          title={formatDocumentTitle(document.nomDocument)}
          pieces={document.piecesJustificatives}
        />
      </ul>
    </ConfirmationDialog>
  );
}
