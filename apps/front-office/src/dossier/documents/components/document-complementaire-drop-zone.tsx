import { FileUpload, FileUploadTitle } from "@etape/ui/components/file-upload";

import { PieceRejections } from "../../components/piece-rejections";
import { PiecesJustificativesTrigger } from "../../components/pieces-justificatives-field";
import { ACCEPT_PIECE_JUSTIFICATIVE } from "../../domain/piece-justificative";
import type { DropZoneState } from "../hooks/use-documents-complementaires";

/** Ce que reçoit `DocumentComplementaireDropZone` : la carte de dépôt, telle que la section la tient. */
export interface DocumentComplementaireDropZoneProps {
  dropZone: DropZoneState;
}

/**
 * La carte de dépôt des documents complémentaires (maquette, écrans 01 et 14) : un dépôt ouvre
 * le bloc « Nouveau document ». Sans titre visible ; le sien nomme le groupe pour les lecteurs d'écran.
 */
export function DocumentComplementaireDropZone({ dropZone }: DocumentComplementaireDropZoneProps) {
  const { triggerRef, rejections, addFichiers, dismissRejection } = dropZone;

  return (
    <FileUpload accept={ACCEPT_PIECE_JUSTIFICATIVE} onFilesAdd={addFichiers}>
      <FileUploadTitle className="sr-only">Ajouter un document complémentaire</FileUploadTitle>
      <PieceRejections rejections={rejections} onDismiss={dismissRejection} />
      <PiecesJustificativesTrigger
        ref={triggerRef}
        dropLabel="Relâchez pour ajouter vos fichiers à un nouveau document"
      />
    </FileUpload>
  );
}
