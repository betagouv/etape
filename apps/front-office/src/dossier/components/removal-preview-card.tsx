import type { ReactNode } from "react";

import { Card, CardTitle } from "@etape/ui/components/card";
import { FileUploadLine, FileUploadList } from "@etape/ui/components/file-upload";
import { Separator } from "@etape/ui/components/separator";

import type { PieceJustificative } from "../domain/piece-justificative";

/** Ce que reçoit `RemovalPreviewCard` : ce qui nomme l'élément supprimé, et ses fichiers. */
export interface RemovalPreviewCardProps {
  title: ReactNode;
  /** Absents pour un élément qui n'en porte pas : un financement. */
  pieces?: readonly PieceJustificative[];
}

/**
 * Un élément tel que la fenêtre de suppression le montre, dans sa liste : son nom, puis ses
 * fichiers cités sans action (maquettes 14 et 15 des démarches, écran 15 de « Mes documents », financements de « Ma formation »).
 */
export function RemovalPreviewCard({ title, pieces = [] }: RemovalPreviewCardProps) {
  return (
    <Card variant="secondary" asChild>
      <li>
        <CardTitle variant="label" asChild>
          <p>{title}</p>
        </CardTitle>
        {pieces.length > 0 && (
          <>
            <Separator />
            <FileUploadList>
              {pieces.map(({ id, fichier }) => (
                <FileUploadLine key={id} name={fichier.name} />
              ))}
            </FileUploadList>
          </>
        )}
      </li>
    </Card>
  );
}
