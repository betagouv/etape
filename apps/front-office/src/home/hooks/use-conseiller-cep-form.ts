import type { SubmitEventHandler } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Control } from "react-hook-form";

import { formatFieldErrorAnnouncement } from "@/dossier/domain/field-error-announcement";
import { useFocusAfterRender } from "@/dossier/hooks/use-focus-after-render";
import { VOLET_FORM_OPTIONS } from "@/dossier/volet-form-options";
import {
  conseillerCepSchema,
  EMAIL_CONSEILLER_FIELD,
  EMAIL_CONSEILLER_LABEL,
  type ConseillerCepFormData,
} from "../conseiller-cep-schema";

/** Ce que renvoie `useConseillerCepForm` : le champ à brancher, son erreur à annoncer et l'envoi. */
export interface UseConseillerCepFormResult {
  control: Control<ConseillerCepFormData>;
  errorAnnouncement: string;
  handleSubmit: SubmitEventHandler<HTMLFormElement>;
}

/** Le formulaire de la fenêtre « Votre conseiller CEP » ; un envoi invalide ramène au champ. */
export function useConseillerCepForm(
  onSubmitValid: (data: ConseillerCepFormData) => void,
): UseConseillerCepFormResult {
  const form = useForm<ConseillerCepFormData>({
    ...VOLET_FORM_OPTIONS,
    resolver: zodResolver(conseillerCepSchema),
    defaultValues: { [EMAIL_CONSEILLER_FIELD]: "" },
  });
  const focusAfterRender = useFocusAfterRender();

  return {
    control: form.control,
    errorAnnouncement: formatFieldErrorAnnouncement(
      EMAIL_CONSEILLER_FIELD,
      { ...form.formState.errors },
      { [EMAIL_CONSEILLER_FIELD]: EMAIL_CONSEILLER_LABEL },
    ),
    handleSubmit: form.handleSubmit(onSubmitValid, () =>
      focusAfterRender(() => form.setFocus(EMAIL_CONSEILLER_FIELD)),
    ),
  };
}
