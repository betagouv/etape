import type { ReactNode } from "react";

import type { TypeProjet } from "@etape/api-contract";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTopBar,
  DialogTrigger,
} from "@etape/ui/components/dialog";
import { Tag } from "@etape/ui/components/tag";

import { TYPE_PROJET_LABELS } from "@/dossier/domain/type-projet";
import { useConseillerCepDialog } from "../hooks/use-conseiller-cep-dialog";
import { ConseillerCepForm } from "./conseiller-cep-form";

/** Ce que reçoit `ConseillerCepDialog` : le type de projet choisi et son bouton d'ouverture. */
export interface ConseillerCepDialogProps {
  typeProjet: TypeProjet;
  /** Le bouton qui ouvre la fenêtre ; il reprend le focus à la fermeture. */
  children: ReactNode;
}

/** L'étape « Votre conseiller CEP » de la création d'un projet. */
export function ConseillerCepDialog({ typeProjet, children }: ConseillerCepDialogProps) {
  const { isOpen, setOpen, creationStatus, createDossier } = useConseillerCepDialog(typeProjet);

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent size="lg">
        <DialogTopBar>
          <Tag status="primary" size="md" multiline>
            {TYPE_PROJET_LABELS[typeProjet]}
          </Tag>
        </DialogTopBar>
        <DialogHeader>
          <DialogTitle>Votre conseiller CEP</DialogTitle>
          <DialogDescription>
            Votre conseiller complète et signe sa partie du dossier. Renseignez son adresse dès
            maintenant&nbsp;: vous pourrez lui envoyer le lien en un clic, depuis la section Mon
            CEP, quand vous serez prêt.
          </DialogDescription>
        </DialogHeader>
        <ConseillerCepForm creationStatus={creationStatus} onSubmitValid={createDossier} />
      </DialogContent>
    </Dialog>
  );
}
