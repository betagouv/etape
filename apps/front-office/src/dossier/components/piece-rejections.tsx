import { FileUploadError } from "@etape/ui/components/file-upload";

import type { DisplayedRejection } from "../hooks/use-pieces-justificatives";

/** Ce que reçoit `PieceRejections` : les fichiers refusés à afficher, et la fermeture de leur message. */
export interface PieceRejectionsProps {
  rejections: readonly DisplayedRejection[];
  onDismiss: (id: string) => void;
}

/** Les fichiers refusés d'un dépôt, chacun avec la raison du refus et de quoi fermer son message. */
export function PieceRejections({ rejections, onDismiss }: PieceRejectionsProps) {
  return rejections.map(({ id, name, message }) => (
    <FileUploadError
      key={id}
      title={name}
      dismissLabel={`Fermer le message sur ${name}`}
      onDismiss={() => onDismiss(id)}
    >
      {message}
    </FileUploadError>
  ));
}
