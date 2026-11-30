import { useId } from "react";
import { Controller, type Control } from "react-hook-form";

import { Card, CardTitle } from "@etape/ui/components/card";
import { FileUploadTitle } from "@etape/ui/components/file-upload";
import { FormCardActions } from "@etape/ui/components/form-card-actions";
import { FormField } from "@etape/ui/components/form-field";
import { Input } from "@etape/ui/components/input";

import { PiecesJustificativesField } from "../../components/pieces-justificatives-field";
import { NOM_DOCUMENT_DESCRIPTION, NOM_DOCUMENT_LABEL } from "../domain/document-complementaire";
import type { CurrentDocumentComplementaireState } from "../hooks/use-documents-complementaires";
import { DOCUMENTS_FIELD, type DocumentsFormData } from "../schema";

/** Ce que reçoit `DocumentComplementaireFields` : le formulaire du volet et le bloc de saisie. */
export interface DocumentComplementaireFieldsProps {
  control: Control<DocumentsFormData>;
  currentDocument: CurrentDocumentComplementaireState;
}

/**
 * Le bloc de saisie d'un document complémentaire (maquette, écrans 10 à 13) : son nom, ses
 * fichiers, « Annuler » et « Enregistrer le document ». Un nouveau document s'y saisit à la place
 * de la carte de dépôt ; un document qu'on renomme, à la place de sa carte.
 */
export function DocumentComplementaireFields({
  control,
  currentDocument,
}: DocumentComplementaireFieldsProps) {
  const titleId = useId();

  return (
    <Card variant="form" role="group" aria-labelledby={titleId}>
      <CardTitle variant="label" asChild>
        <h4 id={titleId}>{currentDocument.title}</h4>
      </CardTitle>

      <div className="flex flex-col gap-5">
        <FormField
          name={DOCUMENTS_FIELD.NOM_DOCUMENT}
          control={control}
          label={NOM_DOCUMENT_LABEL}
          required
          description={NOM_DOCUMENT_DESCRIPTION}
          render={({ field, attributes }) => (
            <Input {...field} {...attributes} onKeyDown={currentDocument.saveOnEnter} />
          )}
        />

        <Controller
          name={DOCUMENTS_FIELD.PIECES_DOCUMENT}
          control={control}
          render={({ field }) => (
            <PiecesJustificativesField
              pieces={field.value}
              onChange={field.onChange}
              options={{
                onLastPieceRemove: currentDocument.removeLastPiece,
                initialRejections: currentDocument.initialRejections,
              }}
            >
              <FileUploadTitle className="sr-only">Fichiers du document</FileUploadTitle>
            </PiecesJustificativesField>
          )}
        />
      </div>

      <FormCardActions
        validateLabel="Enregistrer le document"
        isFilled={currentDocument.isFilled}
        onValidate={currentDocument.validate}
        cancel={{ label: "Annuler", onClick: currentDocument.cancel }}
      />
    </Card>
  );
}
