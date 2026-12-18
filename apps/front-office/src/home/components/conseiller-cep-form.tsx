import { ArrowRightIcon, CircleAlertIcon, Loader2Icon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@etape/ui/components/alert";
import { Button } from "@etape/ui/components/button";
import { DialogBody, DialogClose, DialogFooter } from "@etape/ui/components/dialog";
import { FormField } from "@etape/ui/components/form-field";
import { StatusRegion } from "@etape/ui/components/status-region";

import { EmailInput } from "@/dossier/components/email-input";
import { joinAnnouncements } from "@/lib/join-announcements";
import {
  EMAIL_CONSEILLER_EXAMPLE,
  EMAIL_CONSEILLER_FIELD,
  EMAIL_CONSEILLER_LABEL,
  type ConseillerCepFormData,
} from "../conseiller-cep-schema";
import {
  CREATION_DOSSIER_ANNOUNCEMENTS,
  CREATION_DOSSIER_FAILURE,
  CREATION_DOSSIER_STATUS,
  type CreationDossierStatus,
} from "../domain/creation-dossier";
import { useConseillerCepForm } from "../hooks/use-conseiller-cep-form";

/** Ce que reçoit `ConseillerCepForm` : où en est la création, et de quoi la lancer. */
export interface ConseillerCepFormProps {
  creationStatus: CreationDossierStatus;
  onSubmitValid: (data: ConseillerCepFormData) => void;
}

/** L'adresse du conseiller, facultative, et les boutons de la fenêtre « Votre conseiller CEP ». */
export function ConseillerCepForm({ creationStatus, onSubmitValid }: ConseillerCepFormProps) {
  const { control, errorAnnouncement, handleSubmit } = useConseillerCepForm(onSubmitValid);
  const isCreating = creationStatus === CREATION_DOSSIER_STATUS.PENDING;

  return (
    <form noValidate onSubmit={handleSubmit}>
      <StatusRegion
        message={joinAnnouncements(
          CREATION_DOSSIER_ANNOUNCEMENTS[creationStatus],
          errorAnnouncement,
        )}
      />
      <DialogBody>
        <FormField
          name={EMAIL_CONSEILLER_FIELD}
          control={control}
          label={EMAIL_CONSEILLER_LABEL}
          description={`Format attendu\u00a0: ${EMAIL_CONSEILLER_EXAMPLE}`}
          render={({ field, attributes }) => (
            <EmailInput field={field} attributes={attributes} size="md" autoComplete="off" />
          )}
        />
        <Alert>
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>Aucun e-mail n’est envoyé à votre conseiller à cette étape.</AlertTitle>
          <AlertDescription>
            Si vous n’avez pas son adresse, créez votre projet&nbsp;: vous pourrez l’ajouter plus
            tard.
          </AlertDescription>
        </Alert>
        {creationStatus === CREATION_DOSSIER_STATUS.FAILED && (
          <Alert variant="destructive-subdued">
            <CircleAlertIcon aria-hidden="true" />
            <AlertTitle>{CREATION_DOSSIER_FAILURE.title}</AlertTitle>
            <AlertDescription>{CREATION_DOSSIER_FAILURE.description}</AlertDescription>
          </Alert>
        )}
      </DialogBody>
      {/*
        L'appui sur un bouton garde le focus dans le champ : en sortir revaliderait l'adresse, et
        l'erreur qui apparaît ou disparaît décalerait le bouton avant la fin du clic.
      */}
      <DialogFooter onMouseDown={(event) => event.preventDefault()}>
        <DialogClose asChild>
          <Button type="button" variant="outline" aria-disabled={isCreating}>
            Annuler
          </Button>
        </DialogClose>
        <Button type="submit" aria-disabled={isCreating} aria-busy={isCreating}>
          Créer mon projet
          {isCreating ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <ArrowRightIcon aria-hidden="true" />
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}
