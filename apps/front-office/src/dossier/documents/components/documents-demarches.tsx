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
import type { DemarchesGroup } from "../hooks/use-demarches-groups";
import { DocumentCard } from "./document-card";

/** Ce que reçoit `DocumentsDemarches` : les démarches d'un volet, telles que « Mes documents » les montre. */
export interface DocumentsDemarchesProps {
  group: DemarchesGroup;
}

/** Les justificatifs des démarches d'un volet : son sous-titre, puis un document par démarche validée, ou le texte vide (maquette, écrans 01 et 16). */
export function DocumentsDemarches({ group }: DocumentsDemarchesProps) {
  const voletLabel = findVoletLabel(group.voletId);

  return (
    <div className="flex flex-col gap-3">
      <FormSectionTitle size="subtitle" variant="primary" asChild>
        <h4>{DEMARCHES_VOLET_TITLE[group.voletId]}</h4>
      </FormSectionTitle>
      {group.documents.length === 0 ? (
        <div className="flex flex-col items-start gap-1">
          <FieldDescription>
            {EMPTY_DEMARCHES_TEXT}
            <br />
            {formatEmptyDemarchesHint(voletLabel)}
          </FieldDescription>
          <Button asChild variant="link" size="sm">
            <VoletLink voletId={group.voletId}>Compléter mes démarches</VoletLink>
          </Button>
        </div>
      ) : (
        group.documents.map(({ demarche, title, description }) => (
          <DocumentCard
            key={demarche.id}
            pieces={demarche.piecesJustificatives}
            onChange={(pieces) => group.changePieces(demarche.id, pieces)}
            document={{ title, description, removalNotice: formatRemovalNotice(voletLabel) }}
          />
        ))
      )}
    </div>
  );
}
