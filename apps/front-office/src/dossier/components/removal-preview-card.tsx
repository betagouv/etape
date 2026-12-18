import type { ReactNode } from "react";

import { Card, CardTitle } from "@etape/ui/components/card";
import { FileUploadLine, FileUploadList } from "@etape/ui/components/file-upload";
import { Separator } from "@etape/ui/components/separator";

import type { PieceJustificative } from "../domain/piece-justificative";

/** Ce que reçoit `RemovalPreviewCard` : ce qui nomme l'élément supprimé, ses fichiers et ce qui le décrit. */
export interface RemovalPreviewCardProps {
  title: ReactNode;
  /** Absents pour un élément qui n'en porte pas : un financement. */
  pieces?: readonly PieceJustificative[];
  /** Ce qui décrit l'élément sous son nom : le montant et l'état d'un financement. */
  children?: ReactNode;
}

/**
 * Un élément tel que la fenêtre de suppression le montre, dans sa liste : son nom, puis ses
 * fichiers cités sans action ou ce qui le décrit (maquettes 14 et 15 des démarches, écran 15 de
 * « Mes documents », écran 13 bis de « Ma formation »).
 */
export function RemovalPreviewCard({ title, pieces = [], children }: RemovalPreviewCardProps) {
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
        {children && (
          <>
            <Separator />
            {children}
          </>
        )}
      </li>
    </Card>
  );
}
