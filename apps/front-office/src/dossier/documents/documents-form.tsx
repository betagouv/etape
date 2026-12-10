import { Controller } from "react-hook-form";

import {
  FormSection,
  FormSectionHeader,
  FormSectionTitle,
} from "@etape/ui/components/form-section";
import { Separator } from "@etape/ui/components/separator";

import {
  PiecesJustificativesField,
  PiecesJustificativesHeader,
} from "../components/pieces-justificatives-field";
import { SectionCounter } from "../components/section-counter";
import { VoletErrorsAlert } from "../components/volet-errors-alert";
import { VoletNotice } from "../components/volet-notice";
import { getStatutDocument } from "../domain/statut-document";
import { PROGRESS_UNIT } from "../domain/statut-volet";
import type { VoletNoticeContent } from "../domain/volets";
import { useDossierVolets } from "../hooks/use-dossier-volets";
import { useErrorsAlert } from "../hooks/use-errors-alert";
import { DocumentsComplementaires } from "./components/documents-complementaires";
import { DocumentsDemarches } from "./components/documents-demarches";
import { DOCUMENTS_OBLIGATOIRES } from "./domain/document-obligatoire";
import { DOCUMENTS_SECTION, type DocumentsFormData } from "./schema";

/** Ce que reçoit `DocumentsForm` : l'`id` du formulaire, l'encart du volet et la suite d'un envoi. */
export interface DocumentsFormProps {
  formId: string;
  notice?: VoletNoticeContent;
  onSubmitValid: (data: DocumentsFormData) => void;
}

/** Le volet « Mes documents » : les documents obligatoires, puis les justificatifs des démarches et les documents complémentaires. */
export function DocumentsForm({ formId, notice, onSubmitValid }: DocumentsFormProps) {
  const { form, sections, voletErrors, describeStatutChange } = useDossierVolets().documents;
  const { submitCount } = form.formState;
  const { ref: errorsAlertRef, errors: submittedErrors } = useErrorsAlert(submitCount, voletErrors);

  return (
    <>
      <VoletErrorsAlert ref={errorsAlertRef} errors={submittedErrors} />
      <VoletNotice notice={notice} />

      <form
        id={formId}
        noValidate
        onSubmit={form.handleSubmit(onSubmitValid)}
        className="flex flex-col gap-6"
      >
        <FormSection>
          <FormSectionHeader>
            <FormSectionTitle>Documents obligatoires</FormSectionTitle>
            <SectionCounter
              progress={sections[DOCUMENTS_SECTION.OBLIGATOIRES]}
              unit={PROGRESS_UNIT.DOCUMENT}
            />
          </FormSectionHeader>

          {DOCUMENTS_OBLIGATOIRES.map(({ field: name, title, description, dropLabel }) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field }) => (
                <PiecesJustificativesField
                  pieces={field.value}
                  onChange={field.onChange}
                  labels={{ dropLabel }}
                  variant="card"
                  options={{ describeChange: (pieces) => describeStatutChange(name, pieces) }}
                >
                  <PiecesJustificativesHeader
                    title={title}
                    description={description}
                    isRequired
                    statut={getStatutDocument(true, field.value.length)}
                  />
                </PiecesJustificativesField>
              )}
            />
          ))}
        </FormSection>

        <Separator />

        <DocumentsDemarches />

        <DocumentsComplementaires />
      </form>
    </>
  );
}
