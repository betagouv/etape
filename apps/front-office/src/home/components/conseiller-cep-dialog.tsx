import type { ReactNode } from "react";

import { Button } from "@etape/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTopBar,
  DialogTrigger,
} from "@etape/ui/components/dialog";
import { Tag } from "@etape/ui/components/tag";

import { TYPE_PROJET_LABELS, type TypeProjet } from "@/dossier/domain/type-projet";

/** Ce que reçoit `ConseillerCepDialog` : le type de projet choisi et son bouton d'ouverture. */
export interface ConseillerCepDialogProps {
  typeProjet: TypeProjet;
  /** Le bouton qui ouvre la fenêtre ; il reprend le focus à la fermeture. */
  children: ReactNode;
}

/** L'étape « Votre conseiller CEP » de la création d'un projet. */
export function ConseillerCepDialog({ typeProjet, children }: ConseillerCepDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent size="lg" aria-describedby={undefined}>
        <DialogTopBar>
          <Tag status="primary" size="md" multiline>
            {TYPE_PROJET_LABELS[typeProjet]}
          </Tag>
        </DialogTopBar>
        <DialogHeader>
          <DialogTitle>Votre conseiller CEP</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Annuler
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
