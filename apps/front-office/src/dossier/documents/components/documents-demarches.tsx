import { Button } from "@etape/ui/components/button";
import { FieldDescription } from "@etape/ui/components/field";
import { FormSectionTitle } from "@etape/ui/components/form-section";

import { VoletLink } from "../../components/volet-link";
import { formatRemovalNotice } from "../../domain/piece-justificative";
import { findVoletLabel } from "../../domain/volets-dossier";
import {
  DEMARCHES_VOLET_TITLE,
  EMPTY_DEMARCHES_TEXT,
  formatEmptyDemarchesHint,
} from "../domain/document-demarche";
import { useDemarchesGroups } from "../hooks/use-demarches-groups";
import { DocumentCard } from "./document-card";

/** Les justificatifs des démarches, volet par volet : un sous-titre, puis un document par démarche validée, ou le texte vide (maquette, écrans 01 et 16). */
export function DocumentsDemarches() {
  const groups = useDemarchesGroups();

  return groups.map(({ voletId, documents, changePieces }) => {
    const voletLabel = findVoletLabel(voletId);

    return (
      <div key={voletId} className="flex flex-col gap-3">
        <FormSectionTitle size="subtitle" variant="primary" asChild>
          <h4>{DEMARCHES_VOLET_TITLE[voletId]}</h4>
        </FormSectionTitle>
        {documents.length === 0 ? (
          <div className="flex flex-col items-start gap-1">
            <FieldDescription>
              {EMPTY_DEMARCHES_TEXT}
              <br />
              {formatEmptyDemarchesHint(voletLabel)}
            </FieldDescription>
            <Button asChild variant="link" size="sm">
              <VoletLink voletId={voletId}>Compléter mes démarches</VoletLink>
            </Button>
          </div>
        ) : (
          documents.map(({ demarche, title, description }) => (
            <DocumentCard
              key={demarche.id}
              pieces={demarche.piecesJustificatives}
              onChange={(pieces) => changePieces(demarche.id, pieces)}
              document={{ title, description, removalNotice: formatRemovalNotice(voletLabel) }}
            />
          ))
        )}
      </div>
    );
  });
}
