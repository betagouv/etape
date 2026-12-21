import { useState } from "react";
import type { TypeProjet } from "@etape/api-contract";
import { useQueryClient } from "@tanstack/react-query";

import type { ConseillerCepFormData } from "../conseiller-cep-schema";
import { CREATION_DOSSIER_STATUS, type CreationDossierStatus } from "../domain/creation-dossier";
import { CREATE_DOSSIER_MUTATION_KEY, useCreateDossier } from "./use-create-dossier";

/** Ce que renvoie `useConseillerCepDialog` : l'ouverture de la fenêtre et la création du projet. */
export interface UseConseillerCepDialogResult {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
  creationStatus: CreationDossierStatus;
  createDossier: (data: ConseillerCepFormData) => void;
}

/** La fenêtre « Votre conseiller CEP » d'un type de projet. */
export function useConseillerCepDialog(typeProjet: TypeProjet): UseConseillerCepDialogResult {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { mutate, reset, isPending, isError } = useCreateDossier();

  /** Lu dans le cache : `isPending` date du dernier rendu, qu'un double clic peut devancer. */
  function isCreating(): boolean {
    return queryClient.isMutating({ mutationKey: CREATE_DOSSIER_MUTATION_KEY }) > 0;
  }

  function setOpen(nextIsOpen: boolean): void {
    // Fermer pendant l'envoi laisserait croire que rien n'est créé.
    if (isCreating()) return;
    reset();
    setIsOpen(nextIsOpen);
  }

  function createDossier({ emailConseiller }: ConseillerCepFormData): void {
    if (isCreating()) return;
    mutate({ typeProjet, emailConseiller: emailConseiller || undefined });
  }

  return { isOpen, setOpen, creationStatus: resolveStatus(isPending, isError), createDossier };
}

function resolveStatus(isPending: boolean, isError: boolean): CreationDossierStatus {
  if (isPending) return CREATION_DOSSIER_STATUS.PENDING;
  return isError ? CREATION_DOSSIER_STATUS.FAILED : CREATION_DOSSIER_STATUS.IDLE;
}
