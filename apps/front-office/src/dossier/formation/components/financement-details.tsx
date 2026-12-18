import {
  CircleCheckIcon,
  Clock4Icon,
  EuroIcon,
  InfoIcon,
  NotebookPenIcon,
  type LucideIcon,
} from "lucide-react";

import {
  CardDetail,
  CardDetailLabel,
  CardDetails,
  CardDetailValue,
} from "@etape/ui/components/card";
import { Tag, type TagStatus } from "@etape/ui/components/tag";

import {
  CURRENT_FINANCEMENT_FIELD_LABEL,
  CURRENT_FINANCEMENT_PATH,
  formatMontantDemande,
  STATUT_DEMANDE,
  STATUT_DEMANDE_TAG_LABEL,
  type Financement,
  type StatutDemande,
} from "../domain/financement";

interface StatutDemandeTag {
  status: TagStatus;
  Icon: LucideIcon;
}

/** L'étiquette de chaque statut (maquettes 13 et 13 bis). */
const STATUT_DEMANDE_TAG: Record<StatutDemande, StatutDemandeTag> = {
  [STATUT_DEMANDE.NON_ENVOYEE]: { status: "neutral", Icon: InfoIcon },
  [STATUT_DEMANDE.EN_COURS]: { status: "warning", Icon: Clock4Icon },
  [STATUT_DEMANDE.ACCORDEE]: { status: "success", Icon: CircleCheckIcon },
};

/** Ce que reçoit `FinancementDetails` : le financement validé. */
export interface FinancementDetailsProps {
  financement: Financement;
}

/** Le montant demandé et l'état de la demande d'un financement validé : dans sa carte, et dans la fenêtre qui confirme sa suppression (maquettes 13 et 13 bis). */
export function FinancementDetails({ financement }: FinancementDetailsProps) {
  const { status, Icon } = STATUT_DEMANDE_TAG[financement.statutDemande];

  return (
    <CardDetails>
      <CardDetail>
        <CardDetailLabel>
          <EuroIcon aria-hidden="true" />
          {CURRENT_FINANCEMENT_FIELD_LABEL[CURRENT_FINANCEMENT_PATH.montantDemande]}
        </CardDetailLabel>
        <CardDetailValue>{formatMontantDemande(financement)}</CardDetailValue>
      </CardDetail>
      {/* L’étiquette, qui ne se coupe pas, passe sous son libellé quand la ligne est trop courte. */}
      <CardDetail className="flex-wrap gap-y-2">
        <CardDetailLabel>
          <NotebookPenIcon aria-hidden="true" />
          État de la demande
        </CardDetailLabel>
        <CardDetailValue>
          <Tag status={status}>
            <Icon aria-hidden="true" />
            {STATUT_DEMANDE_TAG_LABEL[financement.statutDemande]}
          </Tag>
        </CardDetailValue>
      </CardDetail>
    </CardDetails>
  );
}
