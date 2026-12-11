import { FieldDescription } from "@etape/ui/components/field";
import {
  FormSection,
  FormSectionHeader,
  FormSectionTitle,
} from "@etape/ui/components/form-section";
import { Separator } from "@etape/ui/components/separator";

import { SectionCounter } from "../components/section-counter";
import { VoletErrorsAlert } from "../components/volet-errors-alert";
import { VoletNotice } from "../components/volet-notice";
import { PROGRESS_UNIT } from "../domain/statut-volet";
import type { VoletNoticeContent } from "../domain/volets";
import { useDossierVolets } from "../hooks/use-dossier-volets";
import { useErrorsAlert } from "../hooks/use-errors-alert";
import { DocumentObligatoireField } from "./components/document-obligatoire-field";
import { DocumentsComplementaires } from "./components/documents-complementaires";
import { DocumentsDemarches } from "./components/documents-demarches";
import { FacultatifTag } from "./components/facultatif-tag";
import { DOCUMENTS_OBLIGATOIRES } from "./domain/document-obligatoire";
import { useDemarchesGroups } from "./hooks/use-demarches-groups";
import { DOCUMENTS_SECTION, type DocumentsFormData } from "./schema";

/** Ce que reçoit `DocumentsForm` : l'`id` du formulaire, l'encart du volet et la suite d'un envoi. */
export interface DocumentsFormProps {
  formId: string;
  notice?: VoletNoticeContent;
  onSubmitValid: (data: DocumentsFormData) => void;
}

/** Le volet « Mes documents » : les documents obligatoires, puis les justificatifs des démarches et les documents complémentaires. */
export function DocumentsForm({ formId, notice, onSubmitValid }: DocumentsFormProps) {
  const { form, sections, voletErrors } = useDossierVolets().documents;
  const { submitCount } = form.formState;
  const { ref: errorsAlertRef, errors: submittedErrors } = useErrorsAlert(submitCount, voletErrors);
  const demarchesGroups = useDemarchesGroups();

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

          {DOCUMENTS_OBLIGATOIRES.map((document) => (
            <DocumentObligatoireField key={document.field} document={document} />
          ))}
        </FormSection>

        <Separator />

        {/* Ni section ni séparateur tant qu'aucun des deux volets n'a « oui » à ses démarches. */}
        {demarchesGroups.length > 0 && (
          <>
            <FormSection>
              <div className="flex flex-col gap-3">
                <FormSectionHeader>
                  <FormSectionTitle>Justificatifs de vos démarches</FormSectionTitle>
                  <FacultatifTag />
                </FormSectionHeader>
                <FieldDescription>
                  Attestations, comptes-rendus, synthèses… Les documents qui attestent les démarches
                  déclarées dans votre dossier.
                </FieldDescription>
              </div>

              {demarchesGroups.map((group) => (
                <DocumentsDemarches key={group.voletId} group={group} />
              ))}
            </FormSection>

            <Separator />
          </>
        )}

        <FormSection>
          <FormSectionHeader>
            <FormSectionTitle>Documents complémentaires</FormSectionTitle>
            <FacultatifTag />
          </FormSectionHeader>
          <FieldDescription>
            Tout autre document utile à votre dossier, par exemple le bilan de positionnement ou les
            justificatifs de prérequis demandés par l’organisme de formation.
          </FieldDescription>

          <DocumentsComplementaires />
        </FormSection>
      </form>
    </>
  );
}
