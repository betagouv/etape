import { Fragment } from "react";

import { FieldDescription } from "@etape/ui/components/field";
import {
  FormSection,
  FormSectionHeader,
  FormSectionTitle,
} from "@etape/ui/components/form-section";
import { StatusRegion } from "@etape/ui/components/status-region";

import { useDossierVolets } from "../../hooks/use-dossier-volets";
import { useDocumentsComplementaires } from "../hooks/use-documents-complementaires";
import { DocumentComplementaireCard } from "./document-complementaire-card";
import { DocumentComplementaireDropZone } from "./document-complementaire-drop-zone";
import { DocumentComplementaireFields } from "./document-complementaire-fields";
import { DocumentComplementaireRemovalDialog } from "./document-complementaire-removal-dialog";
import { FacultatifTag } from "./facultatif-tag";

/**
 * « Documents complémentaires » (maquette, écrans 01 et 10 à 15) : la carte de dépôt, ou le bloc
 * d'un nouveau document, puis les documents enregistrés. Un document qu'on renomme redevient bloc
 * de saisie, à sa place.
 */
export function DocumentsComplementaires() {
  const { form } = useDossierVolets().documents;
  const { announcement, dropZone, currentDocument, list, removalDialog } =
    useDocumentsComplementaires(form);
  const currentDocumentFields = currentDocument.isOpen && (
    <DocumentComplementaireFields control={form.control} currentDocument={currentDocument} />
  );

  return (
    <FormSection>
      <FormSectionHeader>
        <FormSectionTitle>Documents complémentaires</FormSectionTitle>
        <FacultatifTag />
      </FormSectionHeader>
      <FieldDescription>
        Tout autre document utile à votre dossier, par exemple le bilan de positionnement ou les
        justificatifs de prérequis demandés par l’organisme de formation.
      </FieldDescription>

      {dropZone.isVisible && <DocumentComplementaireDropZone dropZone={dropZone} />}
      {currentDocument.documentId === null && currentDocumentFields}

      {list.documents.map((document) =>
        document.id === currentDocument.documentId ? (
          <Fragment key={document.id}>{currentDocumentFields}</Fragment>
        ) : (
          <DocumentComplementaireCard
            key={document.id}
            document={document}
            list={list}
            isEditDisabled={currentDocument.isOpen}
          />
        ),
      )}

      <DocumentComplementaireRemovalDialog removalDialog={removalDialog} />
      <StatusRegion message={announcement} />
    </FormSection>
  );
}
