import { useId } from "react";

import { EditRemoveActions } from "@etape/ui/components/edit-remove-actions";
import { FieldDescription } from "@etape/ui/components/field";
import { FileUploadHeader, FileUploadTitle } from "@etape/ui/components/file-upload";
import { Separator } from "@etape/ui/components/separator";

import { PiecesJustificativesField } from "../../components/pieces-justificatives-field";
import {
  EDIT_BLOCKED_MESSAGE,
  formatEditLabel,
  formatRemoveLabel,
  type DocumentComplementaire,
} from "../domain/document-complementaire";
import type { DocumentComplementaireListState } from "../hooks/use-documents-complementaires";

/** Ce que reçoit `DocumentComplementaireCard` : le document enregistré, les documents de la section, et si une saisie est ouverte. */
export interface DocumentComplementaireCardProps {
  document: DocumentComplementaire;
  list: DocumentComplementaireListState;
  /** Vrai pendant une saisie : « Renommer » est grisé, et dit quoi faire d'abord. */
  isEditDisabled: boolean;
}

/**
 * Un document complémentaire enregistré (maquette, écran 14) : son nom, « Renommer » et sa
 * corbeille, puis ses fichiers, qu'on ajoute ou retire depuis la carte. Le dernier fichier
 * emporte le document : la fenêtre de suppression le fait confirmer.
 */
export function DocumentComplementaireCard({
  document,
  list,
  isEditDisabled,
}: DocumentComplementaireCardProps) {
  const noticeId = useId();
  const isBlocked = document.id === list.blockedDocumentId;

  return (
    <PiecesJustificativesField
      pieces={document.piecesJustificatives}
      onChange={(pieces) => list.changePieces(document.id, pieces)}
      variant="card"
      options={{ onLastPieceRemove: () => list.requestLastPieceRemoval(document) }}
    >
      <FileUploadHeader align="center">
        <FileUploadTitle className="min-w-0">{document.nomDocument}</FileUploadTitle>
        <EditRemoveActions
          edit={{
            label: "Renommer",
            accessibleLabel: formatEditLabel(document.nomDocument),
            onClick: () => list.edit(document),
            isDisabled: isEditDisabled,
            describedBy: isBlocked ? noticeId : undefined,
          }}
          remove={{
            accessibleLabel: formatRemoveLabel(document.nomDocument),
            onClick: () => list.requestRemoval(document),
          }}
          editRef={list.registerEditButton(document.id)}
          removeRef={list.registerRemoveButton(document.id)}
        />
      </FileUploadHeader>
      {isBlocked && <FieldDescription id={noticeId}>{EDIT_BLOCKED_MESSAGE}</FieldDescription>}
      <Separator />
    </PiecesJustificativesField>
  );
}
